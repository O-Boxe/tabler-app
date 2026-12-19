import { get } from '#lib/api.js';
import { createRegistry } from '../registry';
import type { Role } from './role-type';

export const roles = createRegistry<Role>();


export async function registerRoles() {
    roles.clear();
    
    const server_roles = await get("/roles?include=table_roles")

    roles.registerMany(server_roles)
}