import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as games from "../models/games.model"
import * as users from "../models/users.model";

const getAllGames = async(req: Request, res: Response): Promise<void> => {
        let specs: string = "";
        if (req.query.hasOwnProperty("q")) {
            const searchString = String(req.query.q);
            specs = `(title LIKE '%${searchString}%' OR description LIKE '%${searchString}%')`;
            // gameList = gameList.filter(item =>
            // item.title.toLowerCase().includes(searchString.toLowerCase()))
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
            // gameList = gameList.filter(item => item.price <= maxPrice)
        }
        if (req.query.hasOwnProperty("reviewerId")) {
            const reviewerId = req.query.reviewerId;
            const reviewerList = convertQueryToNumberList(reviewerId)
            if (reviewerList === null) {
                res.status(400).send("invalid reviewerId value");
                return;
            }
            if (specs !== "") {
                specs += " AND "
            }
            specs += `game_review.user_id IN (${reviewerList})`;
        }
        if (req.query.hasOwnProperty("genreIds")) {
            const genreId = req.query.genreIds;
            const genreList = convertQueryToNumberList(genreId);
            if (genreList === null) {
                res.status(400).send("invalid genreId value");
                return;
            }
            if (specs !== "") {
                specs += " AND "
            }
            specs += `genre_id IN (${genreList})`
        }
        if (req.query.hasOwnProperty("platformIds")) {
            const platformId = req.query.platformIds;
            const platformList = convertQueryToNumberList(platformId);
            if (platformList === null) {
                res.status(400).send("invalid platform value");
                return;
            }
            for (const platfom of platformList) {
                const validPlatform = await games.getPlatform(platfom);
                if (validPlatform === null || validPlatform.length === 0) {
                    res.status(400).send("invalid platformId");
                    return;
                }
            }
            if (specs !== ""){
                specs += " AND "
            }
            specs += `platform_id IN (${platformList})`
        }
        if (req.query.hasOwnProperty("creatorId")) {
            const creatorId = req.query.creatorId;
            const creatorList = convertQueryToNumberList(creatorId);
            if (creatorList === null) {
                res.status(400).send("invalid creatorId value");
                return;
            }
            if (specs !== "") {
                specs += " AND "
            }
            specs += `creator_id IN (${creatorList})`
        }
    let gameList: Game[] = [];
    if (req.query.hasOwnProperty("ownedByMe")) {
            const ownedByMe = Boolean(req.query.ownedByMe);
            if (ownedByMe) {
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
                    gameList = await games.getOwnedGames(currentUser[0].id, specs)

                } catch (err) {
                    Logger.error(err);
                    res.status(401).send("User not found");
                    return;
                }
            }
        } else if (req.query.hasOwnProperty("whishlistedByMe")) {
        const whishlistedByMe = Boolean(req.query.whishlistedByMe);
        if (whishlistedByMe) {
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
                gameList = await games.getWishistGames(currentUser[0].id, specs)
            } catch (err) {
                res.status(500).send();
                return;
            }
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
            if (sortBy === "PRICE_ASC") {
                gameList.sort((a,b)=>a.price-b.price)
            } else if (sortBy === "PRICE_DESC") {
                gameList.sort((a,b)=>b.price-a.price)
            } else if (sortBy === "RATING_ASC") {
                gameList.sort((a,b)=>a.rating-b.rating)
            } else if (sortBy === "RATING_DESC") {
                gameList.sort((a,b)=>b.rating-a.rating)
            } else if (sortBy === "ALPHABETICAL_ASC") {
                gameList.sort((a,b) =>a.title.localeCompare(b.title));
            } else if (sortBy === "ALPHABETICAL_DESC") {
                gameList.sort((a,b) =>b.title.localeCompare(a.title));
            } else if (sortBy === "CREATED_ASC") {
                gameList.sort((a,b) =>a.creationDate.getTime() - b.creationDate.getTime());
            } else if (sortBy === "CREATED_DESC") {
                gameList.sort((a,b) =>b.creationDate.getTime() - a.creationDate.getTime());
            } else {
                res.status(400).send(`Could not sort by ${sortBy}`);
                return;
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