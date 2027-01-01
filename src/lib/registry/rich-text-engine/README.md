# Rich Text Engine

Standalone rich-text editing foundation. It remains isolated from the PDF editor and does not change the PDF editor's existing `textSegments` contract.

## Architecture

- `TextSegmentRegistry`: ordered styled text runs, metadata, marks, attributes, atomic/selectable flags and text mutations.
- `TextLineRegistry`: ordered lines, segment membership, split/merge and per-line height derived from the largest segment font size.
- `TextGeometry`: DOM Range measurements and pointer-to-text-position mapping.
- `CursorRegistry`: line/segment/UTF-16 offset cursor, horizontal/vertical movement and word navigation.
- `TextSelectionRegistry`: independent anchor/focus points, direction and ordered ranges.
- `RichTextEditorRegistry`: keyboard commands and editing operations.
- `RichTextEditor`: low-level focusable contenteditable event surface.
- `RichTextEditorSurface`: renderer and bridge between DOM events and the registries.

## Usage

```svelte
<script lang="ts">
  import { RichTextEditorSurface } from "#lib/registry/rich-text-engine";

  let surface: { getEditor: () => unknown } | undefined;

  const initialContent = [
    { text: "Hello ", style: { fontSize: 16 } },
    { text: "Tabler", style: { fontWeight: 700, color: "#16a34a" } }
  ];
</script>

<RichTextEditorSurface
  bind:this={surface}
  content={initialContent}
  onChange={(segments, plainText) => {
    console.log(segments, plainText);
  }}
/>
```

Content is passed as an ordered array of segment inputs. Newlines in a segment's `text` are expanded into line records. The `onChange` callback serializes line breaks back into newline characters, so the result can be passed to `setContent` or persisted.

## Hauteur des lignes

La hauteur de chaque ligne est calculée automatiquement à partir de la plus grande taille de police de ses segments. Les unités `px`, `pt`, `rem` et `em` sont prises en compte. Il n'existe plus de hauteur globale à configurer dans les options de l'éditeur : deux lignes peuvent avoir des hauteurs différentes.

## Toolbar personnalisable

La surface affiche une barre de mise en forme par défaut (taille, gras, italique, souligné et couleur du texte). Le sélecteur de couleur réutilise le composant du PDF editor (`components/color-picker`) dans un popover et prend en charge la transparence ainsi que la saisie hexadécimale. Pour la masquer, passe `showToolbar={false}`. Pour injecter une interface personnalisée, utilise un snippet Svelte 5 :

```svelte
{#snippet myToolbar(toolbar)}
  <div class="my-toolbar">
    <button onclick={() => toolbar.onToggleStyle("bold")} aria-pressed={toolbar.formatting?.bold === true}>Bold</button>
    <button onclick={() => toolbar.onToggleStyle("italic")} aria-pressed={toolbar.formatting?.italic === true}>Italic</button>
    <input type="number" value={toolbar.formatting?.fontSize ?? 16} onchange={(event) => toolbar.onFontSizeChange(Number(event.currentTarget.value))} />
  </div>
{/snippet}

<RichTextEditorSurface toolbar={myToolbar} />
```

Le snippet reçoit l'état de formatage de la sélection (`bold`, `italic`, `underline`, `fontSize`, `color`), `disabled`, `onToggleStyle`, `onFontSizeChange` et `onTextColorChange`. Le formatage fonctionne aussi sur une partie d'un segment : le moteur découpe le segment pour préserver les styles du texte adjacent. Les changements de style sont intégrés à undo/redo.

### Toolbar externe (position libre)

Si la barre doit être affichée dans une autre zone de l'interface (par exemple une barre fixe au-dessus du canvas), désactive la barre flottante avec `showToolbar={false}` et récupère ses propriétés via `onToolbarPropsChange`. Le callback reçoit les actions liées à cette instance de l'éditeur tant qu'une sélection est active, puis `null` lorsque la sélection est vide.

```svelte
<script lang="ts">
  import {
    RichTextEditorSurface,
    RichTextToolbar,
    type RichTextToolbarProps
  } from "#lib/registry/rich-text-engine";

  let toolbarState = $state<RichTextToolbarProps | null>(null);
</script>

<div class="editor-toolbar">
  {#if toolbarState}
    <RichTextToolbar {...toolbarState} />
  {/if}
</div>

<RichTextEditorSurface
  content={initialContent}
  showToolbar={false}
  onToolbarPropsChange={(props) => (toolbarState = props)}
/>
```

La barre externe agit sur le même moteur et la même sélection : aucun second éditeur ni synchronisation manuelle du contenu n'est nécessaire. Elle peut être rendue dans n'importe quel conteneur du parent.

## Editing commands

- Character insertion through `beforeinput`; paste inserts plain text and supports multiple lines.
- Enter / Shift+Enter creates a new logical line and preserves the style of the split segment.
- Backspace / Delete remove characters, segments, atomic segments, or merge adjacent lines at line boundaries.
- Ctrl/Cmd+Backspace and Ctrl/Cmd+Delete delete a word.
- Arrow keys move the cursor; Ctrl/Cmd+ArrowLeft/ArrowRight move by word; Up/Down use measured DOM geometry; Home/End move to line boundaries; Ctrl/Cmd+Home/End move to document boundaries.
- Shift+Arrow extends selection; Ctrl/Cmd+A selects all; pointer drag selects text.
- Copy, cut and paste use plain text. Selection is represented by the native DOM Range so partial-segment selections are highlighted at character precision.
- Cursor and selection state are exposed through `onCursorChange` and `onSelectionChange`; content changes through `onChange`.

Atomic segments render as non-editable inline elements. Add one with `{ text: "[Référence]", atomic: true }`. Clicking inside the segment places the caret at its nearest edge (left or right), so text can be inserted before or after it but never inside it. Backspace/Delete remove the whole segment, and selecting it with surrounding text then deleting removes it as a unit.

## Line height and imperative API

```ts
const editor = surface?.getEditor();
editor?.setLineHeight(28);
editor?.insertText("Inserted text");
editor?.insertLineBreak();
editor?.deleteBackward();
editor?.deleteForward();
editor?.selectAll();
```

The surface also exposes `getEditor()`, `setContent(items)` and `focus()`.

## Current scope

The DOM is currently the text measurement and native-selection surface while the registries own the document model. The editor supports basic IME commit handling, but composition behavior varies by browser and needs dedicated cross-browser tests. Rich clipboard serialization, collapsed-cursor typing marks, bidi text navigation, robust grapheme-cluster navigation (including emoji sequences), accessibility announcements and automated browser tests are not implemented yet. This engine is not yet wired into the existing PDF editor.
