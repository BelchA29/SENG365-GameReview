import * as users from "../models/users.model";
import Logger from "../../config/logger";

export async function getUser(id: string|number): Promise<User> {
    try {
        let result: User[];
        result = [];
        if (typeof id === "number") {
            result = await users.getUserById(id);
        } else if (typeof id === "string") {
            result = await users.getUserByEmail(id);
        }
        if (result.length > 0) {
            return result[0];
        }
    } catch (err) {
        Logger.error(err);
        return undefined;
    }
    return null;
}

export async function getUserIdFromToken(token: string | string[]):Promise<number> {
    if (token === null) {
        return null;
    }
    if (typeof token !== "string") {
        token = token[0];
    }
    try {
        const user = await users.getUsersByToken(token);
        if (user.length === 0) {
            return null;
        }
        return user[0].id;
    } catch (err) {
        Logger.error(err);
        return undefined;
    }
}