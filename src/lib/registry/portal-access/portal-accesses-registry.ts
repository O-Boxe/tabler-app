import { get } from '#lib/api.js';
import { createRegistry } from '../registry';
import type { PortalAccess } from './portal-access-type';

export const portal_accesses = createRegistry<PortalAccess>();


export async function registerPortalAccesses() {
    portal_accesses.clear();
    
    const server_portal_accesses = await get("/portal-access")

    portal_accesses.registerMany(server_portal_accesses)
}