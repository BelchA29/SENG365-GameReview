import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as games from "../models/games.model"
import * as users from "../models/users.model"

const getAllGames = async(req: Request, res: Response): Promise<void> => {
    try {
        const result  = await games.getAllGames();
        let gameList = [];
        for (const game of result) {
            let creator: User  = null;
            try {
                const creatorList= await users.getUserById(game.creator_id);
                if(creatorList.length > 0) {
                    creator = creatorList[0];
                } else {
                    res.status(500).send('Could not find creator');
                    return;
                }
            } catch (err) {
                res.status(500).send("couldn't get creator from id");
                return
            }
            const platforms:number[] = []
            try {
                const platformObjects = await games.getGamePlatforms(game.id);
                for (const platformObject of platformObjects) {
                    platforms.push(platformObject.platform_id);
                }
            } catch (err) {
                Logger.error(err);
                res.status(500).send('Could not find platforms');
                return;
            }
            let rating = 0;
            try {
                const ratingObject = await games.getAverageRating(game.id);
                if (ratingObject.length === 0) {
                    rating = 0;
                } else {
                    rating = ratingObject.reduce((acc, item) => acc+item.rating, 0) / ratingObject.length;
                }
            } catch (err) {
                Logger.error(err);
                res.status(500).send('Could not find average rating');
                return;
            }
            const date = new Date(game.creation_date);
            const structure = {
                "gameId": game.id,
                "title": game.title,
                "genreId":game.genre_id,
                "creationDate": date,
                "creatorId": game.creator_id,
                "price": game.price,
                "creatorFirstName": creator.first_name,
                "creatorLastName": creator.last_name,
                "rating": rating,
                "platformIds": platforms
            };
            gameList.push(structure);
        }
        gameList.sort((a, b) => a.creationDate.getTime() - b.creationDate.getTime());
        if (req.query.hasOwnProperty("count")) {
            const startIndex = Number(req.query.startIndex);
            const count = Number(req.query.count);
            gameList = gameList.slice(startIndex, startIndex+count);
        }
        res.status(200).send({games: gameList, count: result.length});
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const getGame = async(req: Request, res: Response): Promise<void> => {
    const id:number = parseInt(req.params.startIndex, 10);
    const count:number = parseInt(req.params.count, 10);
    try {
        const result = await games.getGamesInRange(id, count);
        res.status(200).send(result);
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const addGame = async(req: Request, res: Response): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}


const editGame = async(req: Request, res: Response): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const deleteGame = async(req: Request, res: Response): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}


const getGenres = async(req: Request, res: Response): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const getPlatforms = async(req: Request, res: Response): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

function convertToGame(body: Game) {
    return {
        "gameId": body.id,
        "title": body.title,
        "description": body.description,
        "creationDate": body.creation_date,
        "imageFilename": body.image_filename,
        "creatorId": body.creator_id,
        "genreId":body.genre_id,
        "price": body.price
    }
}

export {getAllGames, getGame, addGame, editGame, deleteGame, getGenres, getPlatforms};