import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as games from "../models/games.model"
import * as users from "../models/users.model";

const getAllGames = async(req: Request, res: Response): Promise<void> => {
    try {
        const result: Game[] = await games.getAllGames();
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
        if (req.query.hasOwnProperty("q")) {
            const searchString = String(req.query.q);
            gameList = gameList.filter(item =>
            item.title.toLowerCase().includes(searchString.toLowerCase()) ||
            item.description.toLowerCase().includes(searchString.toLowerCase()))
        }
        if (req.query.hasOwnProperty("price")) {
            const maxPrice = Number(req.query.price);
            if (isNaN(maxPrice) || maxPrice < 0) {
                res.status(400).send("Invalid price entered");
                return;
            }
            gameList = gameList.filter(item => item.price <= maxPrice)
        }
        if (req.query.hasOwnProperty("reviewerId")) {
            const reviewerId = req.query.reviewerId;
            const reviewerList = convertQueryToNumberList(reviewerId)
            if (reviewerList === null) {
                res.status(400).send("invalid reviewerId value");
                return;
            }
            const reviews = await games.getReviewByReviewer(reviewerList);
            if (reviews.length === 0) {
                res.status(400).send("No reviews with id");
                return;
            }
            const gamesWithReviews: Game[] = [];
            for (const review of reviews) {
                const game = await games.getGameById(review.game_id);
                if (!(gamesWithReviews.some((gameId) => gameId.id === game[0].id))) {
                    gamesWithReviews.push(game[0]);
                }
            }
            gameList = gameList.filter((game1) => gamesWithReviews.some((game2) => game1.gameId === game2.id));
        }
        if (req.query.hasOwnProperty("genreIds")) {
            const genreId = req.query.genre_ids;
            const genreList = convertQueryToNumberList(genreId);
            if (genreList === null) {
                res.status(400).send("invalid genreId value");
                return;
            }
            gameList = gameList.filter((game1) => game1.genreId in genreList);
        }
        if (req.query.hasOwnProperty("platformIds")) {
            const platformId = req.query.platformIds;
            const platformList = convertQueryToNumberList(platformId);
            if (platformList === null) {
                res.status(400).send("invalid platform value");
                return;
            }
            gameList = gameList.filter((game1) => platformList.some(value => value in game1.platformIds));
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

function convertQueryToNumberList(requestList:any) {
    let idList: number[] = [];
    if (typeof requestList === "string") {
        idList = [Number(requestList)]
    } else if (Array.isArray(requestList)) {
        idList = requestList.map((id)=> Number(id));
    } else {
        return null;
    }
    if (idList.some(isNaN)) {
        return null;
    }
    return idList;
}

export {getAllGames, getGame, addGame, editGame, deleteGame, getGenres, getPlatforms};