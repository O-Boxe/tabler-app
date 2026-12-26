import type { Component, Snippet } from 'svelte';
import type { PdfEditorRepository } from './pdf-editor-repository';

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

export interface PdfComponentRuntimeProps {
  id: number;
  repository: PdfEditorRepository;
  restProps: Record<string, unknown>;
  children?: Snippet;
}

export interface PdfEditorMenuRuntimeProps {
  componentId: number;
  repository: PdfEditorRepository;
  onUpdate: (props: Record<string, unknown>) => void;
}

export interface PdfEditorMenuDefinition {
  type: string;
  label: string;
  description: string;
  component: Component<PdfEditorMenuRuntimeProps>;
}

export interface PdfEditorMenuRegistrar {
  register: (definition: PdfEditorMenuDefinition) => PdfEditorMenuDefinition;
}

export interface PdfComponentTypeDefinition {
  type: string;
  name: string;
  description: string;
  component: Component<PdfComponentRuntimeProps>;
  menus: string[];
  properties: PdfComponentProperty[];
  presets: PdfComponentPreset[];
  canHaveChildren: boolean;
}

export type PdfComponentTypeRegistrar = {
  register: (definition: PdfComponentTypeDefinition) => PdfComponentTypeDefinition;
};
