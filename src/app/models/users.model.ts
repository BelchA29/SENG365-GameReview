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


export async function getUserByEmail (email: string): Promise<any> {
    Logger.info(`Getting user with email: ${email}`);
    const conn = await getPool().getConnection();
    const query = 'select * from user where email = ?';
    const [ rows ] = await conn.query(query, [email]);
    await conn.release();
    return rows;
}

export async function getUserById (id: number): Promise<any> {
    Logger.info(`Getting user with email: ${id}`);
    const conn = await getPool().getConnection();
    const query = 'select * from user where id = ?';
    const [ rows ] = await conn.query(query, [id]);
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

export async function unauthoriseUsers () {
    Logger.info(`tokens all null`);
    const conn = await getPool().getConnection();
    const query = 'update user set auth_token= NULL ';
    const [ result ] = await conn.query(query );
    await conn.release();
    return result;
}

export async function updateUser (id: number, email: string, firstName: string, lastName: string, password: any) {
    Logger.info(`Update user with email: ${id}`);
    const conn = await getPool().getConnection();
    const query = 'update user set (email, first_name, last_name, password) values (?,?,?) where id = ?';
    const [ result ] = await conn.query(email, query, [firstName, lastName, password, id]);
    await conn.release();
    return result;
}