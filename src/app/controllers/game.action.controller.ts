import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as games from "../models/games.model"
import * as users from "../models/users.model"
import * as actions from "../models/game.action.model";

const addGameToWishlist = async(req: Request, res: Response): Promise<void> => {
    Logger.info("POST game to Wishlist");
    let token = req.headers["x-authorization"] || null
    if (token === null) {
        res.status(401).send('Invalid Token');
        return;
    }
    if (typeof token !== "string") {
        token = token[0];
    }
    let user;
    try {
        const userList = await users.getUsersByToken(token)
        if (userList.length === 0){
            res.status(401).send("Unauthorized");
            return;
        }
        user = userList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (user === undefined) {
        res.status(401).send("Unauthorized");
        return;
    }
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)) {
        res.status(400).send("Invalid game id");
        return;
    }
    let game;
    try {
        const gameList = await games.getGameById(gameId);
        if (gameList.length === 0) {
            res.status(404).send("No game found");
            return;
        }
        game = gameList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (game === undefined) {
        res.status(404).send("No game found");
        return;
    }
    if (game.creatorId === user.id) {
        res.status(403).send("Forbidden, created game");
        return;
    }
    try {
        const owned = await games.getOwnedGamesByUserId(user.id, `game.id = ${gameId} AND `);
        if (owned.length > 0) {
            res.status(403).send("Forbidden, already owned");
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    try {
        const result = await actions.addToWishlist(gameId, user.id)
        res.status(200).send(result)
        return;
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}

const removeGameFromWishlist = async(req: Request, res: Response): Promise<void> => {
    Logger.info("DELETE game from wishlist")
    let token = req.headers["x-authorization"] || null
    if (token === null) {
        res.status(401).send('Invalid Token');
        return;
    }
    if (typeof token !== "string") {
        token = token[0];
    }
    let user;
    try {
        const userList = await users.getUsersByToken(token)
        if (userList.length === 0){
            res.status(401).send("Unauthorized");
            return;
        }
        user = userList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (user === undefined) {
        res.status(401).send("Unauthorized");
        return;
    }
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)) {
        res.status(400).send("Invalid game id");
        return;
    }
    let game;
    try {
        const gameList = await games.getGameById(gameId);
        if (gameList.length === 0) {
            res.status(404).send("No game found");
            return;
        }
        game = gameList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (game === undefined) {
        res.status(404).send("No game found");
        return;
    }
    try {
        const currentWish = await games.getWishlistGamesByUserId(user.id, `game.id = ${gameId} AND `);
        if (currentWish.length === 0) {
            res.status(403).send("Not on wishlist")
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    try {
        await actions.removeFromWishlist(gameId, user.id)
        res.status(200).send("Removed")
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}

const addGameToOwned = async(req: Request, res: Response): Promise<void> => {
    Logger.info("POST game to Wishlist");
    let token = req.headers["x-authorization"] || null
    if (token === null) {
        res.status(401).send('Invalid Token');
        return;
    }
    if (typeof token !== "string") {
        token = token[0];
    }
    let user;
    try {
        const userList = await users.getUsersByToken(token)
        if (userList.length === 0){
            res.status(401).send("Unauthorized");
            return;
        }
        user = userList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (user === undefined) {
        res.status(401).send("Unauthorized");
        return;
    }
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)) {
        res.status(400).send("Invalid game id");
        return;
    }
    let game;
    try {
        const gameList = await games.getGameById(gameId);
        if (gameList.length === 0) {
            res.status(404).send("No game found");
            return;
        }
        game = gameList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (game === undefined) {
        res.status(404).send("No game found");
        return;
    }
    if (game.creatorId === user.id) {
        res.status(403).send("Forbidden, created game");
        return;
    }
    try {
        await actions.addToOwned(gameId, user.id)
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    try {
        const owned = await games.getWishlistGamesByUserId(user.id, `game.id = ${gameId} AND `);
        if (owned.length > 0) {
            await actions.removeFromWishlist(gameId, user.id)
        }
        res.status(200).send()
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}

const removeGameFromOwned = async(req: Request, res: Response): Promise<void> => {
    Logger.info("DELETE game from owned")
    let token = req.headers["x-authorization"] || null
    if (token === null) {
        res.status(401).send('Invalid Token');
        return;
    }
    if (typeof token !== "string") {
        token = token[0];
    }
    let user;
    try {
        const userList = await users.getUsersByToken(token)
        if (userList.length === 0){
            res.status(401).send("Unauthorized");
            return;
        }
        user = userList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (user === undefined) {
        res.status(401).send("Unauthorized");
        return;
    }
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)) {
        res.status(400).send("Invalid game id");
        return;
    }
    let game;
    try {
        const gameList = await games.getGameById(gameId);
        if (gameList.length === 0) {
            res.status(404).send("No game found");
            return;
        }
        game = gameList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (game === undefined) {
        res.status(404).send("No game found");
        return;
    }
    try {
        const currentWish = await games.getOwnedGamesByUserId(user.id, `game.id = ${gameId} AND `);
        if (currentWish.length === 0) {
            res.status(403).send("Not owned")
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    try {
        await actions.removeFromOwned(gameId, user.id)
        res.status(200).send("Removed")
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}

export {addGameToWishlist, removeGameFromWishlist, addGameToOwned, removeGameFromOwned};