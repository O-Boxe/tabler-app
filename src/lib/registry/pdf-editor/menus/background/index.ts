import Menu from './background-menu.svelte';
import type { PdfEditorMenuRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfEditorMenuRegistrar) {
  return registry.register({
    type: 'background',
    label: 'Fond',
    description: 'Couleur et apparence de l’arrière-plan.',
    component: Menu
  });
}
