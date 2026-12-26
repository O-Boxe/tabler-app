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

/**
 * Runtime contract shared by every PDF component.
 * Each component owns its root element, reads its own registry state,
 * and forwards editor interactions from that root.
 */
export interface PdfComponentRuntimeProps {
  id: number;
  selectedId?: number | null;
  repository: PdfEditorRepository;
  onSelect?: (id: number) => void;
  onMove?: (componentId: number, targetParentId: number) => void;
  children?: Snippet;
}

export interface PdfComponentTypeDefinition {
  type: string;
  name: string;
  description: string;
  component: Component<PdfComponentRuntimeProps>;
  properties: PdfComponentProperty[];
  presets: PdfComponentPreset[];
  canHaveChildren: boolean;
}

export type PdfComponentTypeRegistrar = {
  register: (definition: PdfComponentTypeDefinition) => PdfComponentTypeDefinition;
};
