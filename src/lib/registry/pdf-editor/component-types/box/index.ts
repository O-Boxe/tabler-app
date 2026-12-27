import BoxComponent from './components/box.svelte';
import { Columns2, Rows2, PanelsTopLeft } from 'lucide-svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'box',
    name: 'Box',
    description: 'Conteneur permettant de structurer le contenu.',
    component: BoxComponent,
    canHaveChildren: true,
    editors: ['layout', 'spacing', 'background', 'border'],
    presets: [
      { name: 'Colonne', icon: Columns2, description: 'Organise les éléments verticalement.', props: { direction: 'column', gap: 8, padding: 12, background: '#ffffff' } },
      { name: 'Ligne', icon: Rows2, description: 'Organise les éléments horizontalement.', props: { direction: 'row', gap: 8, padding: 12, background: '#ffffff' } },
      { name: 'Carte', icon: PanelsTopLeft, description: 'Conteneur avec fond et espacement.', props: { direction: 'column', gap: 12, padding: 16, background: '#f3f4f6', borderRadius: 8 } }
    ]
  });
}
