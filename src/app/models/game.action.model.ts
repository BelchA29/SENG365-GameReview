import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function addToWishlist(gameId:number, userId:number) {
    Logger.info("Adding to Wishlist");
    const conn = await getPool().getConnection();
    const query = "INSERT INTO wishlist (game_id, user_id) VALUES (?,?)";
    const [ result ] = await conn.query(query, [gameId, userId]);
    await conn.release();
    return result;
}

export async function removeFromWishlist(gameId:number, userId:number) {
    Logger.info("Removed from Wishlist");
    const conn = await getPool().getConnection();
    const query = "DELETE FROM wishlist WHERE game_id=? AND user_id=?";
    const [ result ] = await conn.query(query, [gameId, userId]);
    await conn.release();
    return result;
}

export async function addToOwned(gameId:number, userId:number) {
    Logger.info("Adding to Owned");
    const conn = await getPool().getConnection();
    const query = "INSERT INTO owned (game_id, user_id) VALUES (?,?)";
    const [ result ] = await conn.query(query, [gameId, userId]);
    await conn.release();
    return result;
}

export async function removeFromOwned(gameId:number, userId:number) {
    Logger.info("Removed from Owned");
    const conn = await getPool().getConnection();
    const query = "DELETE from owned where game_id=? AND user_id=?";
    const [ result ] = await conn.query(query, [gameId, userId]);
    await conn.release();
    return result;
}

export async function removeAllFromOwned(gameId:number) {
    Logger.info("Removed all instances from owned");
    const conn = await getPool().getConnection();
    const query = "DELETE from owned where game_id=?";
    const [ result ] = await conn.query(query, [gameId]);
    await conn.release();
    return result;
}

export async function removeAllFromWishlist(gameId:number) {
    Logger.info("Removed all instances from wishlist");
    const conn = await getPool().getConnection();
    const query = "DELETE from wishlist where game_id=?";
    const [ result ] = await conn.query(query, [gameId]);
    await conn.release();
    return result;
}