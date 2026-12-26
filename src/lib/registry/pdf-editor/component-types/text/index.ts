import TextComponent from './components/text.svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'text',
    name: 'Texte',
    description: 'Bloc de texte simple.',
    component: TextComponent
  });
}
