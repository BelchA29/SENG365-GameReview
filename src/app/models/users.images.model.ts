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

export async function updateUserImage (id: number, filename: string): Promise<any> {
    Logger.info(`Update image for user ${id} to ${filename}`);
    const connection = await getPool().getConnection();
    const query = 'update user set image_filename=? where id = ?';
    const result = await connection.query(query, [filename, id]);
    await connection.release();
    return result;
}

export async function deleteUserImage (id: number): Promise<any> {
    Logger.info(`Remove image for user ${id}`);
    const connection = await getPool().getConnection();
    const query = "UPDATE user SET image_filename=null where id = ?";
    const [ result ] = await connection.query(query, [id]);
    await connection.release();
    return result;
}