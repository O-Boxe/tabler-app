import BoxComponent from './components/box.svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'box',
    name: 'Boîte',
    description: 'Conteneur permettant de regrouper et organiser des composants.',
    component: BoxComponent
  });
}
