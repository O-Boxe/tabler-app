import { createTypeRegistry } from '../registry';
import type { CustomFieldType } from './custom-table-field-type';

export const customTableFieldTypes = createTypeRegistry<CustomFieldType>();


import textFieldType from './field-types/text';
import uuidFieldType from './field-types/uuid';

export function registerDefaultFieldType() {
    customTableFieldTypes.register(textFieldType)
    customTableFieldTypes.register(uuidFieldType)
    
}