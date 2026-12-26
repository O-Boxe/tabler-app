import Menu from './spacing-menu.svelte';
import type { PdfEditorMenuRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfEditorMenuRegistrar) {
  return registry.register({
    type: 'spacing',
    label: 'Espacement',
    description: 'Marges et distances entre les éléments.',
    component: Menu
  });
}
