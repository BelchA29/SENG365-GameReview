import Logger from "../../config/logger";
import { getPool } from "../../config/db";

export async function getImage(id:number) {
    Logger.info("Getting game image");
    const conn = await getPool().getConnection();
    const query = "SELECT image_filename as imageFilename FROM game WHERE id = ?";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function setImage(gameId:number, filename:string) {
    Logger.info("Set game image");
    const conn = await getPool().getConnection();
    const query = "UPDATE game SET image_filename=? WHERE id = ?";
    const [ result ] = await conn.query(query, [filename, gameId]);
    await conn.release();
    return result;
}