import Menu from './layout-menu.svelte';
import type { PdfEditorMenuRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfEditorMenuRegistrar) {
  return registry.register({
    type: 'layout',
    label: 'Disposition',
    description: 'Organisation et alignement des éléments.',
    component: Menu
  });
}
