import BoxComponent from './components/box.svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'box',
    name: 'Box',
    description: 'Conteneur permettant de structurer le contenu.',
    component: BoxComponent,
    canHaveChildren: true,
    presets: [
      { name: 'Colonne', description: 'Organise les éléments verticalement.', props: { direction: 'column', gap: 8, padding: 12, background: '#ffffff' } },
      { name: 'Ligne', description: 'Organise les éléments horizontalement.', props: { direction: 'row', gap: 8, padding: 12, background: '#ffffff' } },
      { name: 'Carte', description: 'Conteneur avec fond et espacement.', props: { direction: 'column', gap: 12, padding: 16, background: '#f3f4f6' } }
    ],
    properties: [
      { key: 'direction', label: 'Direction', type: 'select', options: [
        { label: 'Colonne', value: 'column' },
        { label: 'Ligne', value: 'row' }
      ] },
      { key: 'gap', label: 'Espacement', type: 'number', min: 0, max: 100, step: 1 },
      { key: 'padding', label: 'Marge intérieure', type: 'number', min: 0, max: 100, step: 1 },
      { key: 'background', label: 'Arrière-plan', type: 'color' }
    ]
  });
}
