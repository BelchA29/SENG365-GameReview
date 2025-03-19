import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as users from "../models/users.images.model"
import {getUser} from "./user.controller";
import fs from "mz/fs";
import path from "path";

const getImage = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`GET image from user: ${req.params.id}`)
    const id: number = parseInt(req.params.id, 10);
    let filename = null;
    try {
        const result = await users.getUsersImage(id)
        if (result.length > 0) {
            filename = `${result[0][0].image_filename}`;
        } else {
            res.status(404).send('User image not found');
        }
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
        res.status(401).send('Invalid Token');
        return;
    }
    const imageType = req.headers["content-type"];
    Logger.debug(imageType);
    Logger.debug(req.body.length)
    try {
        const filename = "user" + req.params.id+".jpg";
        const filepath = path.join(__dirname, `../../../storage/images/`, filename);
        fs.writeFileSync(filepath, req.body);
        users.updateUserImage(id, filename)
        res.status(201).send("Image set");
    } catch (err) {
        Logger.error(err);
        res.status(500).send("Couldn't save file");
        return;
    }
}

const deleteImage = async (req: Request, res: Response): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export {getImage, setImage, deleteImage}