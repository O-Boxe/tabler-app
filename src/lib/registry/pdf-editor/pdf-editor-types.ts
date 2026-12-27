import type { Component, Snippet } from 'svelte';
import type { PdfEditorRepository } from './pdf-editor-repository.svelte';

export type PdfComponentType = 'page' | 'box' | 'text';

export interface PdfComponentPreset {
  name: string;
  description: string;
  icon?: Component;
  props: Record<string, unknown>;
}

/** A logical variable declared by a component, independent from the input data. */
export interface PdfComponentVariable {
  id: string;
  name: string;
  contextId: string | null;
  type: string;
  config?: Record<string, unknown>;
}

/** A repeatable Box creates a logical context for each item at render time. */
export interface PdfIteration {
  id: string;
  contextName: string;
  parentContextId: string | null;
}

export interface PdfEditorComponent {
  id: number;
  type: string;
  props: Record<string, unknown>;
  variables: PdfComponentVariable[];
  children: number[];
}

export interface PdfComponentRuntimeProps {
  id: number;
  class?: string;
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
  icon: Component;
  editors: PdfComponentEditor[];
  presets: PdfComponentPreset[];
  canHaveChildren: boolean;
}

export type PdfComponentTypeRegistrar = {
  register: (definition: PdfComponentTypeDefinition) => PdfComponentTypeDefinition;
};
