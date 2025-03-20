import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as userImages from "../models/users.images.model"
import * as users from "../models/users.model"
import {getUser} from "./user.controller";
import fs from "mz/fs";
import path from "path";

const getImage = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`GET image from user: ${req.params.id}`)
    const id: number = parseInt(req.params.id, 10);
    if (isNaN(id)) {
        res.status(400).send("invalid id");
    }
    let filename = null;
    try {
        const result = await userImages.getUsersImage(id)
        filename = `${result[0][0].image_filename}`;
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
    if (filename === null) {
        res.status(404).send("Image not found");
        return;
    }
    res.sendfile(`storage/images/${filename}`);
}

const setImage = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`PUT image for user ${req.params.id}`);
    const id: number = parseInt(req.params.id, 10);
    // check id is a number
    if (isNaN(id)){
        res.status(400).send('Invalid Input')
        return;
    }
    // check a user with the id exists
    const user = await getUser(id) || null;
    if (user === null) {
        res.status(404).send("Unknown Id")
        return ;
    }

    // check authorisation
    const token = req.headers["x-authorization"] || null
    if (token === null || token!== user.auth_token) {
        res.status(403).send('Invalid Token');
        return;
    }

    let newImage: boolean = false;
    try {
        const currentImage = await userImages.getUsersImage(id);
        newImage =  (currentImage[0][0].image_filename === null)
    } catch (err) {
        res.status(500).send();
        return
    }
    const imageType = req.headers["content-type"].split("/")[1];
    if (!(["png", "jpg", "jpeg",'gif'].includes(imageType))) {
        res.status(400).send("invalid image type");
        return
    }
    try {
        const filename = "user" + req.params.id+`.${imageType}`;
        const filepath = path.join(__dirname, `../../../storage/images/`, filename);
        fs.writeFileSync(filepath, req.body);
        userImages.updateUserImage(id, filename)
        if (newImage) {
            res.status(201).send('Image added');
        } else {
            const oldImageName = user.image_filename
            Logger.debug(oldImageName)
            Logger.debug(filename)
            const oldFilepath = path.join(__dirname, `../../../storage/images/`, oldImageName);
            await fs.unlinkSync(oldFilepath);
            res.status(200).send("Image updated");
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send("Couldn't save file");
        return;
    }
}

const deleteImage = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`DELETE image for user ${req.params.id}`);
    let token = req.headers["x-authorization"] || null
    if (typeof token !== "string") {
        token = token[0];
    }
    const userId = parseInt(req.params.id,10);
    if (isNaN(userId)) {
        res.status(400).send("invalid user id");
        return;
    }
    let user;
    try {
        const userList = await users.getUserById(userId)
        if (userList.length === 0) {
            res.status(404).send("No user with given id");
            return;
        }
        user = userList[0]
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (token === null || token !== user.auth_token) {
        res.status(403).send("Unauthorized");
        return;
    }
    if (user.image_filename === null) {
        res.status(404).send("No image to delete");
        return;
    }
    try {
        const filepath = path.join(__dirname, `../../../storage/images/`, user.image_filename);
        await fs.unlink(filepath)
        await userImages.deleteUserImage(user.id)
        res.status(200).send("Image deleted");
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export {getImage, setImage, deleteImage}