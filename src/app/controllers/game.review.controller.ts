import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as reviews from "../models/game.reviews.model"
import * as users from "../models/users.model"
import * as games from "../models/games.model"
import * as schemas from "../resources/schemas.json"
import {validate} from "../services/validator";


const getGameReviews = async(req: Request, res: Response): Promise<void> => {
    Logger.info("Getting game review");
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)){
        res.status(400).send("Invalid review id");
        return;
    }
    try {
        const result = await reviews.getReviewByGameId(gameId)
        if (result.length === 0){
            res.status(404).send("No review review found");
            return;
        }
        res.status(200).send(result)
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}

const addGameReview = async(req: Request, res: Response): Promise<void> => {
    Logger.info("Adding game review");
    const validation = await validate(schemas.game_review_post, req.body);
    if (validation !== true) {
        res.status(400).send(`Bad Request: ${validation.toString()}`);
        return;
    }
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)){
        res.status(400).send("Invalid game id");
        return;
    }
    const review = req.body.review;
    const rating = parseInt(req.body.rating, 10);
    if (isNaN(rating) || rating < 1 || rating > 10) {
        res.status(400).send(`Rating required`);
        return;
    }
    if (review !== undefined && review.length > 512) {
        res.status(400).send("Review length is too long");
        return;
    }
    let token = req.headers["x-authorization"]
    if (token === null) {
        res.status(403).send("invalid authorization value");
        return;
    }
    if (typeof token !== "string"){
        token = token[0]
    }
    let user;
    try {
        const userList = await users.getUsersByToken(token)
        if (userList.length === 0){
            res.status(403).send("Unauthorized user");
            return;
        }
        user = userList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (token === null || user.token !== token) {
        res.status(403).send("Unauthorized");
        return;
    }
    let game;
    try {
        const gameList = await games.getGameById(gameId);
        if (gameList.length === 0){
            res.status(404).send("No game found");
            return;
        }
        game = gameList[0];
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    if (game.creatorId === user.id) {
        res.status(403).send("Unauthorized");
        return;
    }
    try {
        const currentReview = await reviews.getReviewByGameId(gameId);
        for (const r of currentReview) {
            if (r.reviewerId === user.id) {
                res.status(403).send("Review already made");
                return;
            }
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
    try {
        const result = await reviews.addReview(gameId, user.id, review, rating)
        res.status(201).send({"reviewId":result.insertId});
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}




export {getGameReviews, addGameReview};