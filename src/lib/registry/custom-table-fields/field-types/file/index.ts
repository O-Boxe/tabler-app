import type { CustomFieldType } from '../../custom-table-field-type';
import FileInput from './components/FileInput.svelte';
import FileDisplay from './components/FileDisplay.svelte';
import type { FileFieldConfig, FileFieldValue } from './types';

const fileFieldType: CustomFieldType<FileFieldConfig, FileFieldValue> = {
	type: 'file',
	label: 'Fichier',
	description: 'Un fichier stocké dans le service central de fichiers',
	filterOperators: [],
	filterOperatorsToFieldType: null,
	bindableTypes: null,
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: FileInput,
	DisplayComponent: FileDisplay
};

export type { FileFieldConfig, FileFieldValue };
export default fileFieldType;
