import type { CustomTableField } from '../custom-table-fields/custom-table-field-type';

export interface CustomTable {
	uuid: string;
	plural_name: string;
	singular_name: string;
	normalized_name: string;
	slug: string;
	symbol: string;
	custom_fields: Array<CustomTableField>;
	relation_display_fields?: string[][] | null;
	relation_filter_fields?: string[] | null;
	created_at: string;
	updated_at: string;
}
