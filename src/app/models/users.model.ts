import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function insert(email: any, firstName: any, lastName: any, password: any) {
    Logger.info(`Inserting user with email: ${email}`);
    const conn = await getPool().getConnection();
    const query = 'insert into user (email, first_name, last_name, password) VALUES (?,?,?,?)';
    const [ result ] = await conn.query(query, [email, firstName, lastName, password]);
    await conn.release();
    return result;
}


// const insert = async (email: string, firstName: string, lastName: string, password: string): Promise<any> => {
//
// }