import Menu from './border-menu.svelte';
import type { PdfEditorMenuRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfEditorMenuRegistrar) {
  return registry.register({
    type: 'border',
    label: 'Bordure',
    description: 'Contour, épaisseur et arrondi.',
    component: Menu
  });
}
