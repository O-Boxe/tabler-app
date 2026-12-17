import Component from '../shared/block-layout.svelte';
import EditorComponent from '../shared/block-editor.svelte';
import type { RecordViewComponentDefinition } from '../types';

export { default } from '../shared/block-layout.svelte';

export const block2Definition: RecordViewComponentDefinition = {
	type: 'block_2',
	label: 'Bloc · 2 colonnes',
	fieldTypes: null,
	Component,
	EditorComponent,
	canCreate: (fields) => fields.length > 0,
	create: (fields) => {
		const field = fields[0];
		if (!field) return null;
		return {
			type: 'block_2',
			children: Array.from({ length: 2 }, () => ({
				type: 'field_value',
				field_uuid: field.uuid
			}))
		};
	},
	getLabel: () => 'Bloc · 2 colonnes',
	isValid: (value, isValidChild) =>
		typeof value === 'object' &&
		value !== null &&
		'type' in value &&
		value.type === 'block_2' &&
		'children' in value &&
		Array.isArray(value.children) &&
		value.children.length === 2 &&
		value.children.every(isValidChild),
	clone: (component, cloneChildren) =>
		component.type === 'block_2'
			? { ...component, children: cloneChildren(component.children) }
			: component
};
