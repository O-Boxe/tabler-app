import Menu from './repetition-menu.svelte';
import type { PdfEditorMenuRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfEditorMenuRegistrar) {
  return registry.register({
    type: 'repetition',
    label: 'Répétition',
    description: 'Déclare un contexte logique pour répéter ce conteneur.',
    component: Menu
  });
}
