import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function getAllGames():Promise<Game[]> {
    Logger.info("Getting all games");
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM game";
    const [ result ] = await conn.query(query);
    await conn.release();
    return result;
}

export async function getGameById(id: number): Promise<Game[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM game WHERE id = ?";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getGamesInParameters (specification:string): Promise<Game[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM game WHERE "+specification;
    Logger.debug(query)
    const [ result ] = await conn.query(query);
    await conn.release();
    return result;
}

export async function getGamePlatforms(id:number):Promise<any[]> {
    Logger.info(`Getting game platforms for ${id} from database`);
    const conn = await getPool().getConnection();
    const query = "SELECT platform_id FROM game_platforms WHERE game_id = ?";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getAverageRating(id:number):Promise<any[]> {
    Logger.info(`Getting average reviews from database`);
    const conn = await getPool().getConnection();
    const query = "SELECT rating FROM game_review WHERE game_id = ?";
    const [result] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getReviewByReviewer(id:number[]):Promise<Review[]> {
    Logger.info("Get Review by reviewer id")
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM game_review WHERE user_id IN (?)";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getPlatforms(ids: number[]):Promise<any[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT * from game_platforms WHERE platform_id in (?)";
    const [ result ] = await conn.query(query, [ids]);
    await conn.release();
    return result;
}

export async function getOwnedGames(id:number):Promise<any[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM owned WHERE user_id = ?";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getWishlistGames(id:number):Promise<any[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM wishlist WHERE id = ?";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}