import PageComponent from './components/page.svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'page',
    name: 'Page',
    description: 'Page principale du document PDF.',
    component: PageComponent,
    canHaveChildren: true,
    presets: [],
    properties: [
      { key: 'format', label: 'Format', type: 'select', options: [
        { label: 'A4', value: 'A4' },
        { label: 'A5', value: 'A5' },
        { label: 'Letter', value: 'Letter' }
      ] },
      { key: 'orientation', label: 'Orientation', type: 'select', options: [
        { label: 'Portrait', value: 'portrait' },
        { label: 'Paysage', value: 'landscape' }
      ] },
      { key: 'padding', label: 'Marge intérieure', type: 'number', min: 0, max: 150, step: 1 }
    ]
  });
}
