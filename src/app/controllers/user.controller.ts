import {Request, Response} from "express";
import Logger from '../../config/logger';
import * as schemas from '../resources/schemas.json'
import {validate} from "../services/validator";
import * as users from '../models/users.model'
import {hash, compare} from "../services/passwords";
import {getUserIdFromToken} from "./game.controller";


const register = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`Registering controller: ${req.body.email}`);

    // validate the fields in the request body are suitable for registering a user
    const validation = await validate(schemas.user_register, req.body);
    if (validation !== true) {
        res.statusMessage = `Bad Request: ${validation.toString()}`;
        res.status(400).send();
        return;
    }

    // check the email is not already in use by another user
    const currentUser = await getUser(req.body.email) || null;
    if (currentUser !== null) {
        res.status(403).send(`User already exists ${currentUser}`);
    }

    // assign the request fields to constants
    const {firstName, lastName, email} = req.body;
    const password = await hash(req.body.password);

    // register the user (add them to the database)
    try {
        const registeredResult = await users.insert(email, firstName, lastName, password);
        res.status(201).send({"userId": registeredResult.insertId});
    } catch (err) {
        Logger.error(err);
        res.statusMessage = `Error registering user ${email}: ${err.message}`;
        res.status(500).send();
    }
}

const login = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`Log in user ${req.body.email}`);

    // Check all inputs are valid and not missing any unnecessary fields
    const validation = await validate(schemas.user_login, req.body);
    if (validation !== true) {
        res.statusMessage = `Invalid login`;
        res.status(400).send();
        return;
    }
    const {email, password} = req.body;
    let currentUser = null;
    try {
        currentUser = await getUser(email)
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
        return;
    }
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

    // Authorise the user
    try {
        await users.authoriseUser(currentUser.email);
    } catch (err) {
        Logger.error(err);
        res.status(500).send();
    }
    const newUser: User = await getUser(currentUser.email);
    const result = {"userId": newUser.id, "token": newUser.token};
    res.status(200).send(result);
}

const logout = async (req: Request, res: Response): Promise<void> => {
    Logger.info("Logout current user")

    // check that the user is logged in
    let token = req.headers["x-authorization"] || null
    const authorisedUserId = await getUserIdFromToken(token)
    if (authorisedUserId === null) {
        res.status(401).send('Unauthorized');
        return;
    } else if (authorisedUserId === undefined) {
        res.status(500).send();
        return;
    }

    // get the token from the request header
    if (typeof token !== "string"){
        token = token[0]
    }

    // log the user out
    try {
        await users.unauthoriseUser(token);
        res.status(200).send();
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const view = async (req: Request, res: Response): Promise<void> => {
    const id = parseInt(req.params.id, 10);
    Logger.info(`View user ${id}`);
    const token = req.headers["x-authorization"] || null;
    const authenticatedUserId = await getUserIdFromToken(token)
    if (authenticatedUserId === undefined) {
        res.status(500).send();
        return;
    }
    if (isNaN(id)) {
        res.status(401).send('Invalid id');
        return;
    }
    // retrieve the user from the database based on its id
    try {
        const result = await getUser(id);
        if (result === null) {
            res.status(404).send('User not found');
            return;
        }
        const userDetails = result
        // check if the user is authorised to see the users email
        let authorisedDetails
        if (userDetails.id === authenticatedUserId) {
            authorisedDetails = {
                "email": userDetails.email,
                "firstName": userDetails.firstName,
                "lastName": userDetails.lastName
            }
        } else {
            authorisedDetails = {
                "firstName": userDetails.firstName,
                "lastName": userDetails.lastName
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
    const token = req.headers["x-authorization"] || null;
    const authenticatedUserId = await getUserIdFromToken(token);
    if (authenticatedUserId === undefined) {
        res.status(500).send();
        return;
    }
    // check that there is a valid id
    const id = parseInt(req.params.id,10)
    if (isNaN(id)) {
        res.status(400).send('Invalid Input')
        return;
    }

    // get the user from the provided valid id
    let currentUser: User = null;
    try {
        currentUser = await getUser(id);
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
        return;
    }
    if (currentUser === null) {
        res.status(404).send('User not found');
        return;
    }
    // Check the current user is logged in
    if (currentUser.token === null || currentUser.id !== authenticatedUserId) {
        res.status(403).send('Invalid access');
        return;
    }

    if ("password" in req.body && !("currentPassword" in req.body) || (!("password" in req.body) && "currentPassword" in req.body)) {
        res.status(400).send("Invalid entries");
        return;
    }

    // Match the request body to the update user schema
    const validation = await validate(schemas.user_edit, req.body);
    if (validation !== true) {
        res.statusMessage = `Invalid Input`;
        res.status(400).send();
        return;
    }

    // check if there is an email change that it is not already in use
    if ("email" in req.body) {
        const taken = await getUser(req.body.email)
        if (taken !== null){
            res.status(403).send("Email already in use");
            return;
        }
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
            res.status(403).send('Invalid password');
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

    // Update user
    try{
        const result = users.updateUser(id, email, firstName, lastName, password);
        res.status(200).send(result);
    } catch (err) {
        Logger.error(err);
        res.status(500).send(err);
    }
}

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
    }
    return null;
}

export {register, login, logout, view, update}