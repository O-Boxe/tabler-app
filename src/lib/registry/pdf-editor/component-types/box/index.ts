import BoxComponent from './components/box.svelte';
import BoxSizeMenu from './components/box-size-menu.svelte';
import { Box, Rows3, Columns3, CreditCard } from '@lucide/svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'box',
    name: 'Box',
    description: 'Conteneur permettant de structurer le contenu.',
    component: BoxComponent,
    icon: Box,
    canHaveChildren: true,
    editors: [BoxSizeMenu, 'repetition', 'layout', 'spacing', 'background', 'border'],
    presets: [
      { name: 'Pile verticale', description: '', icon: Rows3, props: { direction: 'column', gap: 8, padding: 12, background: '#ffffff' } },
      { name: 'Pile horizontale', description: '', icon: Columns3, props: { direction: 'row', gap: 8, padding: 12, background: '#ffffff' } },
      { name: 'Carte', description: '', icon: CreditCard, props: { direction: 'column', gap: 12, padding: 16, background: '#f3f4f6', borderRadius: 8 } }
    ]
  });
}
