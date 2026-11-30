import { get } from '#lib/api.js';
import { customTableFields } from '../custom-table-fields/custom-table-fields-registry';
import { createRegistry } from '../registry';
import type { CustomTable } from './custom-table-type';

export const customTables = createRegistry<CustomTable>();

export async function registerCustomTables() {
    customTables.clear();
    
    const tables = await get("/custom-tables?include=fields")

    customTables.registerMany(tables)


    for (const table of tables) {
        customTableFields.registerMany(table.custom_fields)
    }
}