import { createTypeRegistry } from '../registry';
import type { CustomFieldType } from './custom-table-field-type';

export const customTableFieldTypes = createTypeRegistry<CustomFieldType<any, any>>();

import textFieldType from './field-types/text';
import uuidFieldType from './field-types/uuid';
import idFieldType from './field-types/id';
import booleanFieldType from './field-types/boolean';
import dateFieldType from './field-types/date';
import dateTimeFieldType from './field-types/datetime';
import decimalFieldType from './field-types/decimal';
import jsonFieldType from './field-types/json';
import multiSelectFieldType from './field-types/multiselect';
import numberFieldType from './field-types/number';
import relationFieldType from './field-types/relation';
import relationMultipleFieldType from './field-types/relation-multiple';
import selectFieldType from './field-types/select';
import calculationFieldType from './field-types/calculation';
import createdAtFieldType from './field-types/created-at';
import updatedAtFieldType from './field-types/updated-at';
import roleFieldType from './field-types/role';
import fileFieldType from './field-types/file';

export function registerDefaultFieldType() {
	customTableFieldTypes.register(textFieldType);
	customTableFieldTypes.register(uuidFieldType);
	customTableFieldTypes.register(idFieldType);
	customTableFieldTypes.register(booleanFieldType);
	customTableFieldTypes.register(dateFieldType);
	customTableFieldTypes.register(dateTimeFieldType);
	customTableFieldTypes.register(decimalFieldType);
	customTableFieldTypes.register(jsonFieldType);
	customTableFieldTypes.register(multiSelectFieldType);
	customTableFieldTypes.register(numberFieldType);
	customTableFieldTypes.register(relationFieldType);
	customTableFieldTypes.register(relationMultipleFieldType);
	customTableFieldTypes.register(selectFieldType);
	customTableFieldTypes.register(calculationFieldType);
	customTableFieldTypes.register(createdAtFieldType);
	customTableFieldTypes.register(updatedAtFieldType);
	customTableFieldTypes.register(roleFieldType);
	customTableFieldTypes.register(fileFieldType);
}
