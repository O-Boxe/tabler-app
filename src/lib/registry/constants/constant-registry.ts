import { get } from '#lib/api.js';
import { createRegistry } from '../registry';
import type { Constant } from './constant-type';

export const constants = createRegistry<Constant>();


export async function registerConstants() {
    constants.clear();
    
    const server_constants = await get("/constants")

    constants.registerMany(server_constants)
}