import * as bcrypt from 'bcrypt';
import Logger from "../../config/logger";

const hash = async (password: string): Promise<string> => {
    return await bcrypt.hash(password, 12);
}

const compare = async (password: string, comp: string): Promise<boolean> => {
    let valid: boolean = false;
    try {
        valid = await bcrypt.compare(password, comp)
    } catch (err) {
        Logger.error(err.message);
    }
    return valid;
}

export {hash, compare}