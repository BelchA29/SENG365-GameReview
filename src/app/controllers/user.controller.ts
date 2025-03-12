import {Request, Response} from "express";
import Logger from '../../config/logger';
import * as schemas from '../resources/schemas.json'
import {validate} from "../services/validator";
import * as users from '../models/users.model'
import {hash, compare} from "../services/passwords";


const register = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`Registering controller: ${req.body.email}`);
    const validation = await validate(schemas.user_register, req.body);
    if (validation !== true) {
        res.statusMessage = `Bad Request: ${validation.toString()}`;
        res.status(400).send();
        return;
    }
    const currentUser = await getUserByEmail(req.body.email)

    if (currentUser !== null) {
        res.status(400).send(`User already exists ${currentUser}`);
    }

    const firstName = req.body.firstName;
    const lastName = req.body.lastName;
    const email = req.body.email;
    const password = await hash(req.body.password);

    try {
        const result = await users.insert(email, firstName, lastName, password);
        res.status(201).send(`user_id: ${result.insertId}`);
    } catch (err) {
        Logger.error(err);
        res.statusMessage = `Error registering user ${email}: ${err.message}`;
        res.status(500).send();
    }
}

const login = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`Log in user ${req.body.email}`);

    const validation = await validate(schemas.user_login, req.body);
    if (validation !== true) {
        res.statusMessage = `Invalid login`;
        res.status(400).send();
        return;
    }
    const email: string = req.body.email;
    const password: string = req.body.password;
    const currentUser = await getUserByEmail(email)
    if (currentUser === null) {
        res.status(401).send('User not found');
        return;
    } else {
        const valid = await compare(password, currentUser.password);
        if (!valid) {
            res.status(401).send('Invalid login');
            return;
        }
    }
    try {
        const result = await users.authoriseUser(currentUser.email);
        res.status(200).send(`user_id: ${result.insertId}`);
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
}

const logout = async (req: Request, res: Response): Promise<void> => {
    Logger.info("Logout current user")
    let token = req.headers["x-authorization"]
    if (typeof token !== "string"){
        token = token[0]
    }
    try {
        users.unauthoriseUser(token);
        res.status(200).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const view = async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id;
    Logger.info(`View user ${id}`);
    try {
        const result = await users.getUserById(parseInt(id, 10));
        if (result.length === 0) {
            res.status(404).send('User not found');
            return;
        }
        const userDetails = result[0]
        let authorisedDetails
        if (userDetails.auth_token !== null) {
            authorisedDetails = {
                "email": userDetails.email,
                "firstName": userDetails.first_name,
                "lastName": userDetails.last_name
            }
        } else {
            authorisedDetails = {
                "firstName": userDetails.first_name,
                "lastName": userDetails.last_name
            }
        }
        res.status(200).send(authorisedDetails);
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const update = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`Update user: ${req.params.id}`);
    if ("password" in req.body && !("currentPassword" in req.body)) {
        res.status(400).send("Invalid entry");
        return;
    }

    // Match the request body to the update user schema
    const validation = await validate(schemas.user_edit, req.body);
    if (validation !== true) {
        res.statusMessage = `Invalid Input`;
        res.status(400).send();
        return;
    }

    // check that there is a valid id
    const id = parseInt(req.params.id,10)
    if (isNaN(id)) {
        res.status(400).send('Invalid Input')
        return;
    }

    // check if there is an email change that it is not already in use
    if ("email" in req.body) {
        const taken = await users.getUserByEmail(req.body.email)
        if (taken.length > 0){
            res.status(403).send("Email already in use");
            return;
        }
    }

    // get the user from the provided valid id
    let currentUser = null;
    try {
        const result = await users.getUserById(id);
        if (result.length === 0) {
            res.status(404).send('User not found');
            return;
        } else {
            currentUser = result[0];
        }
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
        return;
    }

    // assign all changes to fields and persist unchanged fields
    const firstName = req.body.firstName ?? currentUser.firstName;
    const lastName = req.body.lastName ?? currentUser.lastName;
    const email = req.body.email ?? currentUser.email;
    const currentPassword = req.body.currentPassword ?? currentUser.password;

    // check if the password is to be changed that the old password has been given and the new password is different
    let password;
    if ("password" in req.body) {
        const valid = await compare(currentPassword, currentUser.password);
        if (!valid) {
            res.status(403).send('Invalid login');
            return;
        } else {
            password = req.body.password;
            const samePasswords = await  compare(password, currentUser.password);
            if (samePasswords) {
                res.status(403).send('Same password');
                return;
            } else {
                password = await hash(password);
            }

        }
    } else {
        password = currentUser.password;
    }

    // Check the current user is logged in
    if (currentUser.auth_token === null) {
        res.status(403).send('Invalid access');
        return;
    }

    // Update user
    try{
        Logger.debug(`id: ${id}, email: ${email}, firstname: ${firstName}, lastname: ${lastName}, password: ${password}`);
        const result = users.updateUser(id, email, firstName, lastName, password);
        res.status(200).send(result);
    } catch (err) {
        Logger.error(err);
        res.status(500).send(err);
    }
}

async function getUserByEmail(email: string): Promise<any> {
    try {
        const result = await users.getUserByEmail(email);
        if (result.length > 0) {
            return result[0];
        }
    } catch (err) {
        Logger.error(err);
        return null;
    }
}



export {register, login, logout, view, update}