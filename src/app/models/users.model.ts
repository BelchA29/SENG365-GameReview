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


export async function getUserByEmail (email: string): Promise<User[]> {
    Logger.info(`Getting user with email: ${email}`);
    const conn = await getPool().getConnection();
    const query = 'select id, email, first_name as firstName, last_name as lastName, ' +
        'image_filename as imageFilename, password, auth_token as token from user where email = ?';
    const [ rows ] = await conn.query(query, [email]);
    await conn.release();
    return rows;
}

export async function getUserById (id: number): Promise<User[]> {
    Logger.info(`Getting user with Id: ${id}`);
    const conn = await getPool().getConnection();
    const query = 'select id, email, first_name as firstName, last_name as lastName, ' +
        'image_filename as imageFilename, password, auth_token as token from user where id = ?';
    const [ rows ] = await conn.query(query, [id]);
    await conn.release();
    return rows;
}

export async function getUsersByToken (token: string): Promise<User[]> {
    Logger.info(`Getting users by token : ${token}`);
    const conn = await getPool().getConnection();
    const query = 'select id, email, first_name as firstName, last_name as lastName, ' +
        'image_filename as imageFilename, password, auth_token as token from user where auth_token = ?';
    const [ rows ] = await conn.query(query, [token]);
    await conn.release();
    return rows;
}

export async function authoriseUser (email: string) {
    const token = Buffer.from(email).toString('base64');
    Logger.info(`Add token for user: ${email}`);
    const conn = await getPool().getConnection();
    const query = 'update user set auth_token= ? where email = ?';
    const [ result ] = await conn.query(query, [token, email]);
    await conn.release();
    return result;
}

export async function unauthoriseUser (token: string) {
    Logger.info(`set token to null`);
    const conn = await getPool().getConnection();
    const query = 'update user set auth_token=? where auth_token=?';
    const [ result ] = await conn.query(query, [null, token]);
    await conn.release();
    return result;
}

export async function updateUser (id: number, email: string, firstName: string, lastName: string, password: string) {
    Logger.info(`Update user with email: ${id}`);
    const conn = await getPool().getConnection();
    const query = 'update user set email=?, first_name=?, last_name=?, password=? where id = ?';
    const [ result ] = await conn.query(query, [email, firstName, lastName, password, id]);
    await conn.release();
    return result;
}