import Component from '../shared/block-layout.svelte';
import EditorComponent from '../shared/block-editor.svelte';
import type { RecordViewComponentDefinition } from '../types';

export { default } from '../shared/block-layout.svelte';

export const block3Definition: RecordViewComponentDefinition = {
	type: 'block_3',
	label: 'Bloc · 3 colonnes',
	fieldTypes: null,
	Component,
	EditorComponent,
	canCreate: (fields) => fields.length > 0,
	create: (fields) => {
		const field = fields[0];
		if (!field) return null;
		return {
			type: 'block_3',
			children: Array.from({ length: 3 }, () => ({
				type: 'field_value',
				field_uuid: field.uuid
			}))
		};
	},
	getLabel: () => 'Bloc · 3 colonnes',
	isValid: (value, isValidChild) =>
		typeof value === 'object' &&
		value !== null &&
		'type' in value &&
		value.type === 'block_3' &&
		'children' in value &&
		Array.isArray(value.children) &&
		value.children.length === 3 &&
		value.children.every(isValidChild),
	clone: (component, cloneChildren) =>
		component.type === 'block_3'
			? { ...component, children: cloneChildren(component.children) }
			: component
};
