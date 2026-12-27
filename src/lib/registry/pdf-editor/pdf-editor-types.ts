import type { Component, Snippet } from 'svelte';
import type { PdfEditorRepository } from './pdf-editor-repository.svelte.svelte';

export type PdfComponentType = 'page' | 'box' | 'text';

export interface PdfComponentPreset {
  name: string;
  icon: Component;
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
  headerAction?: Component<PdfEditorMenuRuntimeProps>;
}

export interface PdfEditorMenuRegistrar {
  register: (definition: PdfEditorMenuDefinition) => PdfEditorMenuDefinition;
}

/** A shared menu key or a component dedicated to one component type. */
export type PdfComponentEditor = string | Component<PdfEditorMenuRuntimeProps>;

export interface PdfComponentTypeDefinition {
  type: string;
  name: string;
  description: string;
  component: Component<PdfComponentRuntimeProps>;
  editors: PdfComponentEditor[];
  presets: PdfComponentPreset[];
  canHaveChildren: boolean;
}

export type PdfComponentTypeRegistrar = {
  register: (definition: PdfComponentTypeDefinition) => PdfComponentTypeDefinition;
};
