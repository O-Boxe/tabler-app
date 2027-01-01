import type { Component } from 'svelte';

export type FilterOperator =
	| 'eq'
	| 'ne'
	| 'contains'
	| 'starts_with'
	| 'ends_with'
	| 'gt'
	| 'gte'
	| 'lt'
	| 'lte'
	| 'in';

export interface FieldInsertOption {
	label: string;
	value: string;
}

export interface FieldTransformationDefinition {
	name: string;
	label: string;
	description: string;
	arguments: { name: string; label: string; required: boolean }[];
}

export interface FieldTransformationDefinition {
	name: string;
	label: string;
	description: string;
	arguments: { name: string; label: string; required: boolean }[];
}

export interface CustomTableField {
	uuid: string;
	name: string;
	normalized_name: string;
	field_type: string;
	transformations?: FieldTransformationDefinition[];
	props?: Record<string, unknown> | null;
	is_required?: boolean;
	is_unique?: boolean;
	width?: number;
}

export interface CustomFieldType<TConfig = unknown, TValue = unknown> {
	type: string;
	label: string;
	description?: string;
	filterOperators: FilterOperator[];
	filterOperatorsToFieldType: Partial<Record<FilterOperator, string>> | null;
	bindableTypes: string[] | null;
	inserts?: FieldInsertOption[];

	defaultConfig: () => TConfig;
	getChildFields?: (config: TConfig) => CustomTableField[];

	ConfigComponent: Component<{
		config: TConfig;
		onChange: (config: TConfig) => void;
		fields?: CustomTableField[];
	}> | null;

	FilterInputComponent?: Component<{
		value: TValue;
		config: TConfig;
		onChange: (value: TValue) => void;
	}> | null;

	InputComponent: Component<{
		value: TValue;
		config: TConfig;
		onChange: (value: TValue) => void;
	}> | null;

	LineInputComponent?: Component<{
		value: TValue;
		config: TConfig;
		onChange: (value: TValue) => void;
		required?: boolean;
	}> | null;

	DisplayComponent: Component<{
		value: TValue;
		config: TConfig;
	}> | null;
}
