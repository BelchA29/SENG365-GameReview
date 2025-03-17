import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as games from "../models/games.model"
import * as users from "../models/users.model"
import {start} from "node:repl";

const getAllGames = async(req: Request, res: Response): Promise<void> => {
    try {
        let result: Game[] = [];
        let queryLengthCheck = 0;
        if (req.query.hasOwnProperty("startIndex")) {
            queryLengthCheck = 2;
        }
        if (req.query.hasOwnProperty("sortBy")) {
            queryLengthCheck += 1;
        }
        if (req.query.hasOwnProperty("reviewerId")) {
            const reviewId = req.query.reviewerId;
            let reviewIdList: number[];
            if (typeof reviewId === "string") {
                reviewIdList = [Number(reviewId)];
            } else if (Array.isArray(reviewId)) {
                reviewIdList =  reviewId.map((id) => Number(id));
            } else {
                res.status(401).send("Invalid input");
                return;
            }
            if (reviewIdList.some(isNaN)) {
                res.status(400).send("Invalid input");
                return;
            }
            const reviews = await games.getReviewByReviewer(reviewIdList);
            if (reviews.length === 0) {
                res.status(400).send("No reviews with id");
                return;
            }
            for (const review of reviews) {
                const game = await games.getGameById(review.game_id);
                if (!(result.some((gameId) => gameId.id === game[0].id))) {
                    result.push(game[0]);
                }
            }
        } else if (req.query.hasOwnProperty("platformIds")) {
            const platformId = req.query.platformIds;
            let platformIdList: number[];
            if (typeof platformId === "string") {
                platformIdList = [Number(platformId)];
            } else if (Array.isArray(platformId)) {
                platformIdList =  platformId.map((id) => Number(id));
            } else {
                res.status(401).send("Invalid input");
                return;
            }
            if (platformIdList.some(isNaN)) {
                res.status(400).send("Invalid input");
                return;
            }
            const platforms = await games.getPlatforms(platformIdList);
            if (platforms.length === 0) {
                res.status(400).send("No platforms with id");
                return;
            }
            for (const platform of platforms) {
                const game = await games.getGameById(platform.game_id);
                if (!(result.some((gameId) => gameId.id === game[0].id))) {
                    result.push(game[0]);
                }
            }
        } else if (Object.keys(req.query).length > queryLengthCheck) {
            let specification:string = ""
            if (req.query.hasOwnProperty("q")) {
                const q = req.query.q;
                specification += `LOWER(title) LIKE LOWER('%${q}%') OR LOWER(description) LIKE LOWER('%${q}%')`;
            }
            if (req.query.hasOwnProperty("price")) {
                const price = Number(req.query.price);
                if (price < 0){
                    res.status(400).send("Invalid price");
                    return;
                }
                specification += `price < ${price}`;
            }
            if (req.query.hasOwnProperty("genreIds")) {
                const genreIds = req.query.genreIds;
                let genreIdList: number[];
                if (typeof genreIds === "string") {
                    genreIdList = [Number(genreIds)];
                } else if (Array.isArray(genreIds)) {
                    genreIdList =  genreIds.map((id) => Number(id));
                } else {
                    res.status(401).send("Invalid input");
                    return;
                }
                if (genreIdList.some(isNaN)) {
                    res.status(400).send("Invalid input");
                    return;
                }
                specification += `genre_id IN (${genreIdList})`;
            } if (req.query.hasOwnProperty("creatorId")) {
                const creatorId = Number(req.query.creatorId);
                if(isNaN(creatorId)){
                    res.status(400).send("Invalid creator");
                    return;
                }
                specification += `creator_id = ${creatorId}`;
            }
            result = await games.getGamesInParameters(specification);
        } else {
            result  = await games.getAllGames();
        }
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
                "description": game.description,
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
        if (req.query.hasOwnProperty("sortBy")) {
            const sortBy = req.query.sortBy;
            if (sortBy === "PRICE_ASC") {
                gameList.sort((a,b)=>a.price-b.price)
            } else if (sortBy === "PRICE_DESC") {
                gameList.sort((a,b)=>b.price-a.price)
            } else if (sortBy === "RATING_ASC") {
                gameList.sort((a,b)=>a.rating-b.rating)
            } else if (sortBy === "RATING_DESC") {
                gameList.sort((a,b)=>b.rating-a.rating)
            } else {
                res.status(400).send(`Could not sort by ${sortBy}`);
                return;
            }
        } else {
            gameList.sort((a, b) => a.creationDate.getTime() - b.creationDate.getTime());
        }
        // for pagination purposes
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
        res.status(500).send("Not done yet");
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