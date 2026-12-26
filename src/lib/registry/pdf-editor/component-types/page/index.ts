import PageComponent from './components/page.svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'page',
    name: 'Page',
    description: 'Page principale du document PDF.',
    component: PageComponent
  });
}
