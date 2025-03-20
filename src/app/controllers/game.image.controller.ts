import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as gameImages from "../models/game.images.model"
import * as games from "../models/games.model"
import * as users from "../models/users.model"
import path from "path";

const getImage = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`GET image for game ${req.params.id}`);
    const gameId = parseInt(req.params.id, 10);

    if (isNaN(gameId)) {
        res.status(400).send("invalid gameId");
        return;
    }
    try {
        const game = await games.getGameById(gameId);
        if (game.length === 0){
            res.status(404).send("No game found");
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    let filename;
    try {
        const result = await gameImages.getImage(gameId);
        filename = result[0].imageFilename;
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (filename === undefined) {
        res.status(404).send("image not found");
        return;
    }
    try {
        const filepath = path.join(__dirname, `../../../storage/images/${filename}`);
        res.sendFile(filepath);
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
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


export {getImage, setImage};