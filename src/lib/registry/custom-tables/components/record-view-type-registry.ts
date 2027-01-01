import type { Component } from 'svelte';
import type { CustomTable } from '../custom-table-type';
import type { CustomTableRecord, ViewLayoutComponent } from './record-view-types';
import RecordViewDisplay from './record-view-types/record-view-display.svelte';
import RecordPdfView from './record-view-types/record-pdf-view.svelte';
import { get } from '#lib/api.js';

export type RecordViewContext = {
  table: CustomTable;
  record: CustomTableRecord;
  views: CustomTableViewSummary[];
  defaultLayout: ViewLayoutComponent[];
};
export type CustomTableViewSummary = { uuid: string; name: string; layout: ViewLayoutComponent[] };
export type RecordViewTab = {
  id: string;
  label: string;
  group: 'general' | 'document';
  Component: Component<RecordViewTabProps>;
  props: Record<string, unknown>;
};
export type RecordViewTabProps = {
  tableUuid: string;
  recordId: string | number;
  fields: CustomTableField[];
  record: CustomTableRecord;
  layout?: ViewLayoutComponent[];
  mapping?: Record<string, unknown> | unknown[];
  pdfUuid?: string;
  pdfName?: string;
};
export type RecordViewTypeDefinition = {
  type: string;
  evaluate: (context: RecordViewContext) => Promise<RecordViewTab[]> | RecordViewTab[];
};

type ProjectionMapping = {
  uuid: string;
  table_uuid: string;
  pdf_uuid: string;
  mapping: Record<string, unknown> | unknown[];
};

export const recordViewTypeRegistry: Record<string, RecordViewTypeDefinition> = {
  general: {
    type: 'general',
    evaluate: ({ table, record, defaultLayout }) => [{
      id: 'general',
      label: 'Général',
      group: 'general',
      Component: RecordViewDisplay,
      props: { tableUuid: table.uuid, recordId: record.id, fields: table.custom_fields, record, layout: defaultLayout }
    }]
  },
  pdf: {
    type: 'pdf',
    async evaluate({ table, record }) {
      const mappings = await get(`/pdf/projection-mappings?table_uuid=${encodeURIComponent(table.uuid)}`) as ProjectionMapping[];
      const documents = await get('/pdf/documents') as { uuid: string; name: string }[];
      return mappings
        .filter((mapping) => mapping.table_uuid === table.uuid)
        .map((mapping, index) => {
          const document = documents.find((item) => item.uuid === mapping.pdf_uuid);
          const name = document?.name ?? 'Modèle PDF indisponible';
          const duplicates = mappings.filter((item) => item.pdf_uuid === mapping.pdf_uuid).length;
          return {
            id: `pdf:${mapping.uuid}`,
            label: duplicates > 1 ? `${name} · Profil ${index + 1}` : name,
            group: 'document' as const,
            Component: RecordPdfView,
            props: { tableUuid: table.uuid, recordId: record.id, fields: table.custom_fields, record, mapping, pdfUuid: mapping.pdf_uuid, pdfName: name }
          };
        });
    }
  }
};

export async function evaluateRecordViewTabs(context: RecordViewContext): Promise<RecordViewTab[]> {
  const evaluated = await Promise.all(Object.values(recordViewTypeRegistry).map(async (definition) => {
    try {
      return await definition.evaluate(context);
    } catch (error) {
      console.error(`Impossible d’évaluer le type de vue « ${definition.type} ».`, error);
      return [];
    }
  }));
  return evaluated.flat();
}
