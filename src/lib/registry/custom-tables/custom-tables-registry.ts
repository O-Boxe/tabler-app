import { createRegistry } from '../registry';
import type { CustomTable } from './custom-table-type';

export const customTables = createRegistry<CustomTable>();