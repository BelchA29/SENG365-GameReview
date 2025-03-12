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

    const firstName = req.body.firstName;
    const lastName = req.body.lastName;
    const email = req.body.email;
    const password = await hash(req.body.password);
    try {
        const result = await users.getUserByEmail(email);
        if (result.length > 0) {
            res.status(403).send(`User with email ${email} already exists`);
            return;
        }
    } catch (err) {
        Logger.error(err);
        res.status(500).send("Internal Server error");
    }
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
    const email: string = req.body.email;
    const password: string = req.body.password;
    let currentUser: any = null;
    try {
        const result = await users.getUserByEmail(email);
        if (result.length === 0) {
            res.status(403).send('User not found');
            return;
        } else {
            const valid = await compare(password, result[0].password);
            if (!valid) {
                res.status(401).send('Invalid login');
                return;
            } else {
                currentUser = result[0];
            }
        }
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
    if (currentUser === null) {
        res.status(403).send('Invalid login');
    } else {
        try {
            const result = await users.authoriseUser(currentUser.email);
            res.status(200).send(`user_id: ${result.insertId}`);
        } catch (err) {
            Logger.error(err);
            res.status(500).send();
        }
    }
}

const logout = async (req: Request, res: Response): Promise<void> => {
    try {
        res.statusMessage = "Not Implemented";
        res.status(501).send();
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
        res.status(200).send(result);
    } catch (err) {
        Logger.error(err);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const update = async (req: Request, res: Response): Promise<void> => {
    Logger.info(`Update user: ${req.params.id}`);
    const validation = await validate(schemas.user_register, req.body);
    if (validation !== true) {
        res.statusMessage = `Bad Request: ${validation.toString()}`;
        res.status(400).send();
        return;
    }

    const id = req.params.id;
    const firstName = req.body.firstName;
    const lastName = req.body.lastName;
    const email = req.body.email;
    const password = await hash(req.body.password);
    const currentPassword = req.body.current_password;
    let currentUser = null;

    try {
        const result = await users.getUserById(parseInt(id, 10));
        if (result.length === 0) {
            res.status(403).send('User not found');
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
    const valid = await compare(password, currentUser.password);
    if (!valid) {
        res.status(403).send('Invalid login');
        return;
    }else {
        try{
            const result = users.updateUser(parseInt(id,10), email, firstName, lastName, currentPassword);
            res.status(200).send(result);
        } catch (err) {
            Logger.error(err);
            res.status(500).send(err);
        }
    }
}

export {register, login, logout, view, update}