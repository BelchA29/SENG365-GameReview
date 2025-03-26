import Logger from "../../config/logger";
import {getPool} from "../../config/db";

export async function getAllGames():Promise<Game[]> {
    Logger.info("Getting all games");
    const conn = await getPool().getConnection();
    const query = "SELECT game.id as gameId, title, genre_id as genreId, " +
        "creation_date as creationDate, creator_id as creatorId, price, first_name as creatorFirstName, " +
        "last_name as creatorLastName,  COALESCE(AVG(rating), 0) as rating, " +
        "GROUP_CONCAT(DISTINCT platform_id) as platformIds FROM game " +
        "LEFT JOIN game_platforms on game.id = game_platforms.game_id " +
        "LEFT JOIN game_review on game.id = game_review.game_id " +
        "LEFT JOIN user on game.creator_id = user.id " +
        "GROUP BY game.id ORDER BY creation_date ASC" ;
    const [ result ] = await conn.query(query);
    await conn.release();
    return result;
}

export async function getGameById(id: number): Promise<Game[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT game.id as gameId, title, description, genre_id as genreId, " +
        "creation_date as creationDate, creator_id as creatorId, price, first_name as creatorFirstName, " +
        "last_name as creatorLastName,  COALESCE(AVG(rating), 0) as rating, " +
        "GROUP_CONCAT(DISTINCT platform_id) as platformIds FROM game " +
        "LEFT JOIN game_platforms on game.id = game_platforms.game_id " +
        "LEFT JOIN game_review on game.id = game_review.game_id " +
        "LEFT JOIN user on game.creator_id = user.id " +
        "WHERE game.id = ? GROUP BY game.id";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getGamesInParameters (specification:string): Promise<Game[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT game.id as gameId, title, genre_id as genreId, creation_date as creationDate, " +
        "creator_id as creatorId, price, first_name as creatorFirstName, last_name as creatorLastName,  " +
        "COALESCE(AVG(rating), 0) as rating, GROUP_CONCAT(DISTINCT platform_id) as platformIds FROM game " +
        "LEFT JOIN game_platforms on game.id = game_platforms.game_id LEFT JOIN game_review on game.id = game_review.game_id " +
        "LEFT JOIN user on game.creator_id = user.id WHERE "+specification +" GROUP BY game.id ORDER BY creation_date ASC ";
    const [ result ] = await conn.query(query);
    await conn.release();
    return result;
}

export async function getWishlistGamesByUserId(id:number, specification: string):Promise<Game[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT game.id as gameId, title, genre_id as genreId, creation_date as creationDate, " +
        "creator_id as creatorId, price, first_name as creatorFirstName, last_name as creatorLastName,  " +
        "COALESCE(AVG(rating), 0) as rating, GROUP_CONCAT(DISTINCT platform_id) as platformIds FROM game " +
        "LEFT JOIN game_platforms on game.id = game_platforms.game_id LEFT JOIN game_review on game.id = game_review.game_id " +
        "LEFT JOIN user on game.creator_id = user.id JOIN wishlist on game.id = wishlist.game_id " +
        "WHERE "+specification +"wishlist.user_id = ? GROUP BY game.id ORDER BY creation_date ASC ";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getOwnedGamesByUserId(id:number, specification:string):Promise<Game[]> {
    Logger.info(`Get games owned by user ${id}`)
    const conn = await getPool().getConnection();
    const query = "SELECT game.id as gameId, title, genre_id as genreId, creation_date as creationDate, " +
        "creator_id as creatorId, price, first_name as creatorFirstName, last_name as creatorLastName,  " +
        "COALESCE(AVG(rating), 0) as rating, GROUP_CONCAT(DISTINCT platform_id) as platformIds FROM game " +
        "LEFT JOIN game_platforms on game.id = game_platforms.game_id LEFT JOIN game_review on game.id = game_review.game_id " +
        "LEFT JOIN user on game.creator_id = user.id JOIN owned on game.id = owned.game_id " +
        "WHERE "+specification +"owned.user_id = ? GROUP BY game.id ORDER BY creation_date ASC ";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getOwnedGamesByGameId(id:number):Promise<Game[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT DISTINCT(user_id) FROM owned WHERE game_id = ?"
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getWishlistedGamesByGameId(id:number):Promise<Game[]> {
    const conn = await getPool().getConnection();
    const query = "SELECT DISTINCT(user_id) FROM wishlist WHERE game_id = ?"
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getPlatformById(id:number){
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM platform WHERE id = ?";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getPlatforms() {
    Logger.info("Get Platforms");
    const conn = await getPool().getConnection();
    const query = "SELECT id as platformId, name FROM platform";
    const [result] = await conn.query(query);
    await conn.release();
    return result;
}

export async function getGenreById(id:number){
    const conn = await getPool().getConnection();
    const query = "SELECT id as genreId, name FROM genre WHERE id = ?";
    const [ result ] = await conn.query(query, [id]);
    await conn.release();
    return result;
}

export async function getGenres() {
    Logger.info("Get Genres");
    const conn = await getPool().getConnection();
    const query = "SELECT id as genreId, name FROM genre";
    const [result] = await conn.query(query);
    await conn.release();
    return result;
}


export async function getGameByTitle(title:string):Promise<Game[]> {
    Logger.info("Get game by title");
    const conn = await getPool().getConnection();
    const query = "SELECT * FROM game WHERE title = ?";
    const [ result ] = await conn.query(query, [title]);
    await conn.release();
    return result;
}

export async function insertGame(title:string, description:string, creatorId:number, genreId:number, price:number) {
    Logger.info("inserting game into database")
    const conn = await getPool().getConnection();
    const query = "INSERT INTO game (title, description, creation_date, creator_id, genre_id, price) VALUES (?,?,NOW(),?,?,?)";
    const [ result ] = await conn.query(query, [ title, description, creatorId, genreId, price ]);
    await conn.release();
    return result;
}

export async function insertGamePlatform(gameId:number, platformId:number) {
    Logger.info("inserting game platform into the database")
    const conn = await getPool().getConnection();
    const query = "INSERT INTO game_platforms (game_id, platform_id) VALUES (?,?)";
    const [ result ] = await conn.query(query, [gameId, platformId]);
    await conn.release();
    return result;
}

export async function updateGameDetails(gameId: number, title:string, description:string, genreId:number, price:number) {
    Logger.info("Updating the game details in the database")
    const conn = await getPool().getConnection();
    const query = "UPDATE game set title =?, description = ?, genre_id = ?, price = ? WHERE id = ?";
    const [ result ] = await conn.query(query, [ title, description, genreId, price, gameId ]);
    await conn.release();
    return result;
}

export async function deleteAllPlatformsForGameId(gameId:number) {
    Logger.info("Deleting all instances of a game from the platform database")
    const conn = await getPool().getConnection();
    const query = "DELETE FROM game_platforms WHERE game_id = ?";
    const [ result ] = await conn.query(query, [gameId]);
    await conn.release();
    return result;
}

export async function deleteGame(gameId:number) {
    Logger.info("Deleting game from database")
    const conn = await getPool().getConnection();
    const query = "DELETE FROM game WHERE id = ?";
    const [ result ] = await conn.query(query, [gameId]);
    await conn.release();
    return result;
}