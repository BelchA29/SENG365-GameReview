import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function getUsersImage(id: number):Promise<any> {
    Logger.info(`Retrieve image for user ${id}`)
    const connection = await getPool().getConnection();
    const query = 'select image_filename from user where id = ?';
    const rows = await connection.query(query, [id]);
    await connection.release();
    return rows;
}