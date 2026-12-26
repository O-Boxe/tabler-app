import TextComponent from './components/text.svelte';
import type { PdfComponentTypeRegistrar } from '../../pdf-editor-types';

export function register(registry: PdfComponentTypeRegistrar) {
  return registry.register({
    type: 'text',
    name: 'Texte',
    description: 'Bloc de texte personnalisable.',
    component: TextComponent,
    canHaveChildren: false,
    menus: ['spacing', 'background', 'border'],
    presets: [
      { name: 'Titre', description: 'Titre de section.', props: { content: 'Titre', fontSize: 24, textAlign: 'left', color: '#111827' } },
      { name: 'Paragraphe', description: 'Texte courant.', props: { content: 'Votre texte ici…', fontSize: 14, textAlign: 'left', color: '#374151' } },
      { name: 'Texte centré', description: 'Texte aligné au centre.', props: { content: 'Votre texte ici…', fontSize: 14, textAlign: 'center', color: '#374151' } }
    ],
    properties: [
      { key: 'content', label: 'Contenu', type: 'text' },
      { key: 'fontSize', label: 'Taille', type: 'number', min: 6, max: 96, step: 1 },
      { key: 'textAlign', label: 'Alignement', type: 'select', options: [
        { label: 'Gauche', value: 'left' },
        { label: 'Centre', value: 'center' },
        { label: 'Droite', value: 'right' },
        { label: 'Justifié', value: 'justify' }
      ] },
      { key: 'color', label: 'Couleur', type: 'color' }
    ]
  });
}
