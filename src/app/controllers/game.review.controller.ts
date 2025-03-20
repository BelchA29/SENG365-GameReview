import {Request, Response} from "express";
import Logger from "../../config/logger";
import * as reviews from "../models/game.reviews.model"


const getGameReviews = async(req: Request, res: Response): Promise<void> => {
    Logger.info("Getting game review");
    const gameId = parseInt(req.params.id, 10);
    if (isNaN(gameId)){
        res.status(400).send("Invalid review id");
        return;
    }
    try {
        const result = await reviews.getReviewById(gameId)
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
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}




export {getGameReviews, addGameReview};