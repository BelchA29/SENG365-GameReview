import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as gameImages from "../models/game.images.model"
import * as games from "../models/games.model"
import * as users from "../models/users.model"
import path from "path";
import fs from "mz/fs";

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
    Logger.info("POST game image");
    let token = req.headers["x-authorization"] || null
    if (typeof token !== "string") {
        token = token[0];
    }
    if (token === null) {
        res.status(403).send('Invalid Token');
        return;
    }
    let user;
    try {
        const userList = await users.getUsersByToken(token)
        if (userList.length === 0){
            res.status(403).send("Unauthorized");
            return;
        }
        user = userList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)) {
        res.status(400).send("invalid gameId");
    }
    let game;
    try {
        const gameList = await games.getGameById(gameId);
        if (gameList.length === 0){
            res.status(400).send("No such game");
            return;
        }
        game = gameList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (game === undefined) {
        res.status(400).send("No game found");
        return;
    }
    if (user === undefined || user.id !== game.creatorId) {
        res.status(403).send("Unauthorized");
        return;
    }
    const imageType = req.headers["content-type"].split("/")[1];
    if (!(["png", "jpg", "jpeg",'gif'].includes(imageType))) {
        res.status(400).send("invalid image type");
        return;
    }
    const gameTitle = game.title.replace(" ", "_");
    const filename = `${gameTitle}.${imageType}`;
    const filepath = path.join(__dirname, `../../../storage/images/${filename}`);
    try {
        fs.writeFileSync(filepath, req.body);
        const oldImageName = await gameImages.getImage(gameId);
        gameImages.setImage(gameId, filename);
        if (oldImageName[0].imageFilename === null) {
            res.status(201).send("Image added");
        } else {
            const oldImagePath = path.join(__dirname, `../../../storage/images/`, oldImageName[0].imageFilename);
            await fs.unlinkSync(oldImagePath);
            res.status(200).send("Image updated");
        }
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}


export {getImage, setImage};