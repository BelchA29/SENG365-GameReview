import * as bcrypt from 'bcrypt';

const hash = async (password: string): Promise<string> => {
    return await bcrypt.hash(password, 12);
}

const compare = async (password: string, comp: string): Promise<boolean> => {
    return await bcrypt.compare(password, comp);
}

export {hash, compare}