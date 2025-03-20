import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function getReviewById(id: number): Promise<Review[]> {
    Logger.info(`Getting review ${id}`);
    const conn = await getPool().getConnection()
    const query = "SELECT user.id as reviewerId, rating, review, first_name as reviewerFirstName, last_name as reviewerLastName, timestamp " +
        "FROM game_review LEFT JOIN user on user.id = game_review.user_id WHERE game_review.game_id = ? ORDER BY timestamp DESC";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}