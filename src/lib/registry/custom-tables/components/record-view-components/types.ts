import type { CustomTableField } from '../../../custom-table-fields/custom-table-field-type';
import type { CustomTableRecord, ViewLayoutComponent } from '../record-view-types';
import type { Component } from 'svelte';

export type RecordViewComponentProps = {
	component: ViewLayoutComponent;
	fields: CustomTableField[];
	record: CustomTableRecord;
};

export type RecordViewComponentEditorProps = {
	component: ViewLayoutComponent;
	fields: CustomTableField[];
	compatibleFields: CustomTableField[];
	onChange: (component: ViewLayoutComponent) => void;
};

export type RecordViewComponentDefinition = {
	type: ViewLayoutComponent['type'];
	label: string;
	fieldTypes: '*' | readonly string[] | null;
	Component: Component<RecordViewComponentProps>;
	EditorComponent: Component<RecordViewComponentEditorProps>;
	canCreate: (fields: CustomTableField[]) => boolean;
	create: (fields: CustomTableField[], field?: CustomTableField) => ViewLayoutComponent | null;
	getLabel: (component: ViewLayoutComponent, fields: CustomTableField[]) => string;
	isValid: (value: unknown, isValidChild: (value: unknown) => boolean) => boolean;
	clone: (
		component: ViewLayoutComponent,
		cloneChildren: (children: ViewLayoutComponent[]) => ViewLayoutComponent[]
	) => ViewLayoutComponent;
};
