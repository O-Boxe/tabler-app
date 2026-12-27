import TextComponent from './components/text.svelte';
import TextOptionsEditor from './components/text-options-editor.svelte';
import { Type, Heading, AlignLeft, AlignCenter } from '@lucide/svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'text',
    name: 'Texte',
    description: 'Bloc de texte personnalisable.',
    component: TextComponent,
    icon: Type,
    canHaveChildren: false,
    editors: [TextOptionsEditor, 'spacing', 'background', 'border'],
    presets: [
      {
        name: 'Titre',
        description: '',
        icon: Heading,
        props: {
          textSegments: [{ type: 'text', content: 'Titre', style: { fontSize: 24, color: '#111827' } }],
          textAlign: 'left'
        }
      },
      {
        name: 'Paragraphe',
        description: '',
        icon: AlignLeft,
        props: {
          textSegments: [{ type: 'text', content: 'Votre texte ici…', style: { fontSize: 14, color: '#374151' } }],
          textAlign: 'left'
        }
      },
      {
        name: 'Texte centré',
        description: '',
        icon: AlignCenter,
        props: {
          textSegments: [{ type: 'text', content: 'Votre texte ici…', style: { fontSize: 14, color: '#374151' } }],
          textAlign: 'center'
        }
      }
    ]
  });
}

export * from './text-content';
