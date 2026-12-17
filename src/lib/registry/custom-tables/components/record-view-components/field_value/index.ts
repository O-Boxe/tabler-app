import Component from './index.svelte';
import EditorComponent from './editor.svelte';
import type { RecordViewComponentDefinition } from '../types';

export { default } from './index.svelte';

export const fieldValueDefinition: RecordViewComponentDefinition = {
	type: 'field_value',
	label: 'Champ',
	fieldTypes: '*',
	Component,
	EditorComponent,
	canCreate: (fields) => fields.length > 0,
	create: (fields, field) => {
		const target = field ?? fields[0];
		return target ? { type: 'field_value', field_uuid: target.uuid } : null;
	},
	getLabel: (component, fields) =>
		component.type === 'field_value'
			? `Champ · ${fields.find((field) => field.uuid === component.field_uuid)?.name ?? 'Champ supprimé'}`
			: 'Champ',
	isValid: (value) =>
		typeof value === 'object' &&
		value !== null &&
		'type' in value &&
		value.type === 'field_value' &&
		'field_uuid' in value &&
		typeof value.field_uuid === 'string',
	clone: (component) => ({ ...component })
};
