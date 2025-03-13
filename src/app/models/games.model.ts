import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function getGamesInRange(id:number, count:number){
     Logger.info(`Getting game ${id} from database`);
     const conn = await getPool().getConnection();
     const query = "SELECT * FROM game WHERE id >= ? and id <= ?";
     const [ result ] = await conn.query(query, [id, id+count]);
     await conn.release();
     return result;
}

export async function getAllGames():Promise<Game[]> {
    Logger.info("Getting all games");
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM game";
    const [ result ] = await conn.query(query);
    await conn.release();
    return result;
}