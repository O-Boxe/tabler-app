import { createRegistry } from '../registry';
import type { CustomTableField } from './custom-table-field-type';

export const customTableFields = createRegistry<CustomTableField>();