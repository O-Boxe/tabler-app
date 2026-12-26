import type { Component, Snippet } from 'svelte';

export type PdfComponentType = 'page' | 'box' | 'text';
export type PdfPropertyType = 'text' | 'number' | 'select' | 'color';

export interface PdfComponentPropertyOption {
  label: string;
  value: string;
}

export interface PdfComponentProperty {
  key: string;
  label: string;
  type: PdfPropertyType;
  options?: PdfComponentPropertyOption[];
  min?: number;
  max?: number;
  step?: number;
}

export interface PdfComponentPreset {
  name: string;
  description: string;
  props: Record<string, unknown>;
}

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
  properties: PdfComponentProperty[];
  presets: PdfComponentPreset[];
  canHaveChildren: boolean;
}

export type PdfComponentTypeRegistrar = {
  register: (definition: PdfComponentTypeDefinition) => PdfComponentTypeDefinition;
};
