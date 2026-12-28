import type { Component } from 'svelte';
import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
import type { CustomTableRecord, ViewLayoutComponent } from './record-view-types';
import RecordViewDisplay from './record-view-types/record-view-display.svelte';
import RecordPdfView from './record-view-types/record-pdf-view.svelte';

export type RecordViewType = 'record' | 'pdf';

export type RecordViewTypeProps = {
  tableUuid: string;
  recordId: string | number;
  fields: CustomTableField[];
  record: CustomTableRecord;
  layout: ViewLayoutComponent[];
};

export type RecordViewTypeDefinition = {
  type: RecordViewType;
  label: string;
  description: string;
  Component: Component<RecordViewTypeProps>;
};

export const recordViewTypeRegistry: Record<RecordViewType, RecordViewTypeDefinition> = {
  record: {
    type: 'record',
    label: 'Vue du record',
    description: 'Consulter les champs et les informations de cet enregistrement.',
    Component: RecordViewDisplay
  },
  pdf: {
    type: 'pdf',
    label: 'Mapping PDF',
    description: 'Générer un document PDF à partir de cet enregistrement.',
    Component: RecordPdfView
  }
};

export const recordViewTypes = Object.values(recordViewTypeRegistry);
