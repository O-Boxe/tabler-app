import TextComponent from './components/text.svelte';
import TextOptionsEditor from './components/text-options-editor.svelte';
import { Type } from '@lucide/svelte';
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
        description: 'Titre de section.',
        props: {
          textSegments: [{ type: 'text', content: 'Titre', style: { fontSize: 24, color: '#111827' } }],
          textAlign: 'left'
        }
      },
      {
        name: 'Paragraphe',
        description: 'Texte courant.',
        props: {
          textSegments: [{ type: 'text', content: 'Votre texte ici…', style: { fontSize: 14, color: '#374151' } }],
          textAlign: 'left'
        }
      },
      {
        name: 'Texte centré',
        description: 'Texte aligné au centre.',
        props: {
          textSegments: [{ type: 'text', content: 'Votre texte ici…', style: { fontSize: 14, color: '#374151' } }],
          textAlign: 'center'
        }
      }
    ]
  });
}

export * from './text-content';
