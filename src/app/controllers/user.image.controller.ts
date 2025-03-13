import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as users from "../models/users.images.model"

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
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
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