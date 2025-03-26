import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as games from "../models/games.model"
import * as users from "../models/users.model";
import * as reviews from "../models/game.reviews.model";
import * as actions from "../models/game.action.model";
import * as gameImages from "../models/game.images.model";
import {validate} from "../services/validator";
import * as schemas from "../resources/schemas.json";
import path from "path";
import fs from "mz/fs";

const getAllGames = async(req: Request, res: Response): Promise<void> => {
    Logger.info(`GET all games with specs`)
    const validation = await validate(schemas.game_search, req.query);
    if (validation !== true) {
        res.status(400).send(`Bad Request: ${validation.toString()}`);
        return;
    }
        let specs: string = "";
        if (req.query.hasOwnProperty("q")) {
            const searchString = String(req.query.q);
            specs = `(title LIKE '%${searchString}%' OR description LIKE '%${searchString}%')`;
        }
        if (req.query.hasOwnProperty("price")) {
            const maxPrice = Number(req.query.price);
            if (isNaN(maxPrice) || maxPrice < 0) {
                res.status(400).send("Invalid price entered");
                return;
            }
            if (specs !=="") {
                specs += " AND "
            }
            specs += `price <= ${maxPrice}`
        }
        if (req.query.hasOwnProperty("reviewerId")) {
            const reviewerId = req.query.reviewerId;
            if (specs !== "") {
                specs += " AND "
            }
            specs += `game_review.user_id IN (${reviewerId})`;
        }
        if (req.query.hasOwnProperty("genreIds")) {
            const genreId = req.query.genreIds;
            const genreIdArray = Array.isArray(genreId) ? genreId.map(Number) : [Number(genreId)];
            for (const genre of genreIdArray) {
                try {
                    const validPlatform = await games.getGenreById(genre);
                    if (validPlatform === null || validPlatform.length === 0) {
                        res.status(400).send("invalid platformId");
                        return;
                    }
                } catch (e) {
                    Logger.error(e);
                    res.status(500).send();
                    return;
                }
            }
            if (specs !== "") {
                specs += " AND "
            }
            specs += `genre_id IN (${genreId})`
        }
        if (req.query.hasOwnProperty("platformIds")) {
            const platformId = req.query.platformIds;
            const platformIdArray = Array.isArray(platformId) ? platformId.map(Number) : [Number(platformId)];
            for (const platform of platformIdArray) {
                try {
                    const validPlatform = await games.getPlatformById(platform);
                    if (validPlatform === null || validPlatform.length === 0) {
                        res.status(400).send("invalid platformId");
                        return;
                    }
                } catch (err) {
                    Logger.error(err);
                    res.status(500).send();
                    return;
                }
            }
            if (specs !== ""){
                specs += " AND "
            }
            specs += `platform_id IN (${platformId})`
        }
        if (req.query.hasOwnProperty("creatorId")) {
            const creatorId = req.query.creatorId;
            if (specs !== "") {
                specs += " AND "
            }
            specs += `creator_id IN (${creatorId})`
        }
    let gameList: Game[] = [];
        if (req.query.hasOwnProperty("ownedByMe") && req.query.hasOwnProperty("wishlistedByMe")) {
            const owned = Boolean(req.query.ownedByMe);
            const wished = Boolean(req.query.wishlistedByMe);
            if (owned && wished) {
                res.status(200).send({games: [], count: 0});
                return;

            }
        }
    if (req.query.hasOwnProperty("ownedByMe") &&  Boolean(req.query.ownedByMe)) {
            let token = req.headers["x-authorization"] || null
            if (typeof token !== "string") {
                token = token[0];
            }
            if (token === null) {
                res.status(403).send("invalid authorization value");
                return;
            }
            try {
                const currentUser = await users.getUsersByToken(token)
                if (specs !== "") {
                    specs += " AND "
                }
                gameList = await games.getOwnedGamesByUserId(currentUser[0].id, specs)

            } catch (err) {
                Logger.error(err);
                res.status(401).send("User not found");
                return;
            }
        } else if (req.query.hasOwnProperty("wishlistedByMe") && Boolean(req.query.whishlistedByMe)) {
        let token = req.headers["x-authorization"] || null
        if (typeof token !== "string") {
            token = token[0];
        }
        if (token === null) {
            res.status(403).send("invalid authorization value");
            return;
        }
        try {
            if (specs !== "") {
                specs += " AND "
            }
            const currentUser = await users.getUsersByToken(token)
            gameList = await games.getWishlistGamesByUserId(currentUser[0].id, specs)
        } catch (err) {
            res.status(500).send();
            return;
        }
    }
    if (gameList.length === 0) {
        try {
            if (specs === "") {
                gameList = await games.getAllGames()
            } else {
                gameList = await games.getGamesInParameters(specs)
            }
        } catch (err) {
            Logger.error(err);
            res.statusMessage = "Internal Server Error";
            res.status(500).send();
        }
    }
        for (const game of gameList) {
            const basPractice: any = game.platformIds
            game.platformIds = basPractice.split(',').map(Number)
            game.rating = Number(game.rating)
        }


        if (req.query.hasOwnProperty("sortBy")) {
            gameList.sort((a,b)=>a.gameId-b.gameId)
            const sortBy = req.query.sortBy;
            switch(sortBy) {
                case "PRICE_ASC": {
                gameList.sort((a,b)=>a.price-b.price);
                 break;
                } case "PRICE_DESC": {
                    gameList.sort((a,b)=>b.price-a.price);
                    break;
                } case "RATING_ASC": {
                    gameList.sort((a,b)=>a.rating-b.rating);
                    break;
                } case "RATING_DESC": {
                    gameList.sort((a,b)=>b.rating-a.rating);
                    break;
                } case "ALPHABETICAL_ASC": {
                    gameList.sort((a,b) =>a.title.localeCompare(b.title));
                    break;
                } case "ALPHABETICAL_DESC": {
                    gameList.sort((a,b) =>b.title.localeCompare(a.title));
                    break;
                } case "CREATED_ASC": {
                    gameList.sort((a,b) =>a.creationDate.getTime() - b.creationDate.getTime());
                    break;
                } case "CREATED_DESC": {
                    gameList.sort((a,b) =>b.creationDate.getTime() - a.creationDate.getTime());
                    break;
                } default: {
                    res.status(400).send(`Could not sort by ${sortBy}`);
                    return;
                }
            }
        }
        let startIndex = 0;
        if (req.query.hasOwnProperty("startIndex")) {
            const startIndexReq = req.query.startIndex;
            if (!isNaN(Number(startIndexReq))) {
                startIndex = Number(startIndexReq);
            }
        }
        let count = gameList.length - startIndex;
        // for pagination purposes
        if (req.query.hasOwnProperty("count")) {
            if (!isNaN(Number(req.query.count))) {
                count = Number(req.query.count);
            }
        }
        const totalSearchResults = gameList.length;
            gameList = gameList.slice(startIndex, startIndex+count);

            res.status(200).send({games: gameList, count: totalSearchResults});

}

const getGame = async(req: Request, res: Response): Promise<void> => {
    Logger.info(`GET gam with id ${req.params.id}`);
    const id:number = parseInt(req.params.id, 10);
    if (isNaN(id)) {
        res.status(400).send("Invalid id")
        return;
    }
    try {
        const gameList = await games.getGameById(id)
        for (const game of gameList) {
            const basPractice: any = game.platformIds
            game.platformIds = basPractice.split(',').map(Number)
            game.rating = Number(game.rating)
        }
        if (gameList.length === 0) {
            res.status(404).send("game not found");
            return;
        }
        const ownedUsers = await games.getOwnedGamesByGameId(id);
        const wishlistUsers = await games.getWishlistedGamesByGameId(id);
        gameList[0].numberOfOwners = ownedUsers.length;
        gameList[0].numberOfWishlists = wishlistUsers.length;
        res.status(200).send(gameList[0]);
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}

const addGame = async(req: Request, res: Response): Promise<void> => {
    Logger.info("Adding game");
    const token = req.headers['x-authorization'] || null;
    const userId: number = await getUserIdFromToken(token);
    if (userId === null) {
        res.status(401).send('Unauthorized');
        return;
    } else if (userId === undefined) {
        res.status(500).send();
        return;
    }

    // validate the fields in the request body are suitable for adding a game
    const validation = await validate(schemas.game_post, req.body);
    if (validation !== true) {
        res.status(400).send(`Bad Request: ${validation.toString()}`);
        return;
    }
    const { title, description, genreId, platformIds, price } = req.body;

    try {
        const gameWithTitle = await games.getGameByTitle(title);
        if (gameWithTitle.length > 0) {
            res.status(403).send("Game with title exists");
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return ;
    }
    try {
        const gameGenre = await games.getGenreById(genreId)
        if (gameGenre.length === 0) {
            res.status(400).send("Genre doesn't exist");
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500);
        return;
    }
    if (!Array.isArray(platformIds) || platformIds.length === 0) {
        res.status(400).send("At least one platform needed");
        return;
    }
    for (const platformId of platformIds) {
        try {
            const platform = await games.getPlatformById(platformId);
            if (platform.length === 0) {
                res.status(400).send("Platform id doesn't exist");
                return;
            }
        } catch (err) {
            Logger.error(err)
            res.status(500).send()
            return;
        }
    }
    let gameId;
    try {
        const result = await games.insertGame(title, description, userId, genreId, price);
        gameId = result.insertId;
    } catch (err) {
        Logger.error(err)
        res.status(500).send();
        return;
    }
    if (gameId === undefined) {
        res.status(500).send("Game not created");
        return;
    }
    for (const platform of platformIds) {
        try {
            await games.insertGamePlatform(gameId, platform);
        } catch (err) {
            Logger.error(err)
            res.status(500).send();
            return;
        }
    }
    res.status(201).send({"gameId":gameId});
}


const editGame = async(req: Request, res: Response): Promise<void> => {
    Logger.info(`PATCH game with id ${req.params.gameId}`);
    // validate token
    const token = req.headers['x-authorization'] || null;
    const userId: number = await getUserIdFromToken(token);
    if (userId === null) {
        res.status(401).send('Unauthorized');
        return;
    } else if (userId === undefined) {
        res.status(500).send();
        return;
    }
    // check gameId
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)) {
        res.status(400).send("Invalid game id");
    }
    let gameList: Game[] = [];
    try {
        gameList = await games.getGameById(gameId);
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (gameList.length === 0) {
        res.status(404).send("No such game found");
        return;
    }
    const game = gameList[0]
    if (game.creatorId !== userId) {
        res.status(403).send("Incorrect user authorisation")
    }
    // check the values in the request
    const validation = await validate(schemas.game_patch, req.body);
    if (validation !== true) {
        res.status(400).send(`Bad Request: ${validation.toString()}`);
        return;
    }
    const title = req.body.title !== undefined ? req.body.title : game.title;
    const description = req.body.description !== undefined ? req.body.description : game.description;
    const genreId = req.body.genreId !== undefined ? req.body.genreId : game.genreId;
    const price =req.body.price !== undefined ? req.body.price : game.price;
    if (title !== game.title) {
        try {
            const gameWithTitle = await games.getGameByTitle(title);
            if (gameWithTitle.length > 0) {
                res.status(403).send("Game with title exists");
                return;
            }
        } catch (err) {
            Logger.error(err);
            res.status(500).send();
            return;
        }
    }
    if (req.body.genreId !== undefined) {
        try {
            const gameGenre = await games.getGenreById(genreId)
            if (gameGenre.length === 0) {
                res.status(400).send("Genre doesn't exist");
                return;
            }
        } catch (err) {
            Logger.error(err);
            res.status(500);
            return;
        }
    }
    const platformIds = req.body.platformIds;
    if (platformIds !== undefined) {
        if (!Array.isArray(platformIds) || platformIds.length === 0) {
            res.status(400).send("At least one platform needed");
            return;
        }
        for (const platformId of platformIds) {
            try {
                const platform = await games.getPlatformById(platformId);
                if (platform.length === 0) {
                    res.status(400).send("Platform id doesn't exist");
                    return;
                }
            } catch (err) {
                Logger.error(err)
                res.status(500).send()
                return;
            }
        }
    }
    try {
        await games.updateGameDetails(gameId, title, description,genreId, price)
        if (platformIds === undefined) {
            res.status(200).send();
            return;
        }
        await games.deleteAllPlatformsForGameId(gameId)
        for (const platform of platformIds) {
            await games.insertGamePlatform(gameId, platform)
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
}

const deleteGame = async(req: Request, res: Response): Promise<void> => {
    Logger.info(`DELETE game with id ${req.params.id}`);
    // validate token
    const token = req.headers['x-authorization'] || null;
    const userId: number = await getUserIdFromToken(token);
    if (userId === null) {
        res.status(401).send('Unauthorized');
        return;
    } else if (userId === undefined) {
        res.status(500).send();
        return;
    }
    // check gameId
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)) {
        res.status(400).send("Invalid game id");
    }
    let gameList: Game[] = [];
    try {
        gameList = await games.getGameById(gameId);
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (gameList.length === 0) {
        res.status(404).send("No such game found");
        return;
    }
    const game = gameList[0]
    if (game.creatorId !== userId) {
        res.status(403).send("Incorrect user authorisation");
    }
    try {
        const reviewList = await reviews.getReviewByGameId(gameId);
        if (reviewList.length > 0) {
            res.status(403).send("Game has reviews");
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    try {
        const gameImage = await gameImages.getImage(gameId);
        if (gameImage.length > 0) {
            const oldFilepath = path.join(__dirname, `../../../storage/images/`, gameImage[0].imageFilename);
            await fs.unlinkSync(oldFilepath);
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    try {
        await actions.removeAllFromOwned(gameId)
        await actions.removeAllFromWishlist(gameId)
        await games.deleteAllPlatformsForGameId(gameId);
        await games.deleteGame(gameId);
        res.status(200).send();
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}


const getGenres = async(req: Request, res: Response): Promise<void> => {
    try {
        const gameGenres = await games.getGenres()
        res.status(200).send(gameGenres);
    } catch (err) {
        Logger.error(err);
        res.status(500);
    }
}

const getPlatforms = async(req: Request, res: Response): Promise<void> => {
    try {
        const gamePlatforms = await games.getPlatforms()
        res.status(200).send(gamePlatforms);
    } catch (err) {
        Logger.error(err);
        res.status(500);
    }
}

export async function getUserIdFromToken(token: string | string[]):Promise<number> {
    if (token === null) {
        return null;
    }
    if (typeof token !== "string") {
        token = token[0];
    }
    try {
        const user = await users.getUsersByToken(token);
        if (user.length === 0) {
            return null;
        }
        return user[0].id;
    } catch (err) {
        Logger.error(err);
        return undefined;
    }
}

export {getAllGames, getGame, addGame, editGame, deleteGame, getGenres, getPlatforms};