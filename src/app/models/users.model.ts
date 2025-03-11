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


export async function getUser (email: string): Promise<any> {
    Logger.info(`Getting user with email: ${email}`);
    const conn = await getPool().getConnection();
    const query = 'select * from user where email = ?';
    const [ rows ] = await conn.query(query, [email]);
    await conn.release();
    return rows;
}

export async function authoriseUser (email: string) {
    Logger.info(`Add token for user: ${email}`);
    const conn = await getPool().getConnection();
    const query = 'update user set auth_token= ? where email = ?';
    const [ result ] = await conn.query(query, ["token", email]);
    await conn.release();
    return result;
}

export async function unauthoriseUser (email: string) {
    Logger.info(`Add token for user: ${email}`);
    const conn = await getPool().getConnection();
    const query = 'update user set auth_token= ? where email = ?';
    const [ result ] = await conn.query(query, [null, email]);
    await conn.release();
    return result;
}