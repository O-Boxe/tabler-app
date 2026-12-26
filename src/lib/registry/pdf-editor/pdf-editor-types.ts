import type { Component, Snippet } from 'svelte';

export type PdfComponentType = 'page' | 'box' | 'text';

export interface PdfEditorComponent {
  id: number;
  type: string;
  props: Record<string, unknown>;
  children: number[];
}

export interface PdfComponentViewProps {
  component: PdfEditorComponent;
  children?: Snippet;
}

export interface PdfComponentTypeDefinition {
  type: string;
  name: string;
  description: string;
  component: Component<PdfComponentViewProps>;
}

export type PdfComponentTypeRegistrar = {
  register: (definition: PdfComponentTypeDefinition) => PdfComponentTypeDefinition;
};
