import Component from './index.svelte';
import EditorComponent from './editor.svelte';
import { getSelectFieldOptions } from './options.ts';
import type { RecordViewComponentDefinition } from '../types';

export { default } from './index.svelte';

export const selectStepsDefinition: RecordViewComponentDefinition = {
	type: 'select_steps',
	label: 'Étapes de sélection',
	fieldTypes: ['select'],
	Component,
	EditorComponent,
	canCreate: (fields) => fields.some((field) => field.field_type === 'select'),
	create: (fields, field) => {
		const target = field ?? fields.find((candidate) => candidate.field_type === 'select');
		if (!target || target.field_type !== 'select') return null;
		return {
			type: 'select_steps',
			field_uuid: target.uuid,
			order: getSelectFieldOptions(target).map((option) => option.value)
		};
	},
	getLabel: (component, fields) =>
		component.type === 'select_steps'
			? `Étapes · ${fields.find((field) => field.uuid === component.field_uuid)?.name ?? 'Champ supprimé'}`
			: 'Étapes de sélection',
	isValid: (value) =>
		typeof value === 'object' &&
		value !== null &&
		'type' in value &&
		value.type === 'select_steps' &&
		'field_uuid' in value &&
		typeof value.field_uuid === 'string' &&
		'order' in value &&
		Array.isArray(value.order),
	clone: (component) =>
		component.type === 'select_steps' ? { ...component, order: [...component.order] } : component
};
