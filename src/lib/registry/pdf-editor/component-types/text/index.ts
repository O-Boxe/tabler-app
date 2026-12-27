import TextComponent from './components/text.svelte';
import TextOptionsEditor from './components/text-options-editor.svelte';
import { Heading, AlignLeft, AlignCenter } from 'lucide-svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'text',
    name: 'Texte',
    description: 'Bloc de texte personnalisable.',
    component: TextComponent,
    canHaveChildren: false,
    editors: [TextOptionsEditor, 'spacing', 'background', 'border'],
    presets: [
      { name: 'Titre', icon: Heading, description: 'Titre de section.', props: { content: 'Titre', fontSize: 24, textAlign: 'left', color: '#111827' } },
      { name: 'Paragraphe', icon: AlignLeft, description: 'Texte courant.', props: { content: 'Votre texte ici…', fontSize: 14, textAlign: 'left', color: '#374151' } },
      { name: 'Texte centré', icon: AlignCenter, description: 'Texte aligné au centre.', props: { content: 'Votre texte ici…', fontSize: 14, textAlign: 'center', color: '#374151' } }
    ]
  });
}
