import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function getReviewByGameId(id: number): Promise<Review[]> {
    Logger.info(`Getting reviews for game ${id}`);
    const conn = await getPool().getConnection()
    const query = "SELECT user.id as reviewerId, rating, review, first_name as reviewerFirstName, last_name as reviewerLastName, timestamp " +
        "FROM game_review LEFT JOIN user on user.id = game_review.user_id WHERE game_review.game_id = ? ORDER BY timestamp DESC";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function addReview( gameId:number, userId:number, review: string, rating:number) {
    Logger.info(`Adding review for game ${gameId}`);
    const conn = await getPool().getConnection();
    const query = "INSERT INTO game_review (game_id, user_id, rating, review, timestamp) VALUES (?,?,?,?, NOW())";
    const [ result ] = await conn.query(query, [gameId, userId, rating, review]);
    await conn.release();
    return result;
}