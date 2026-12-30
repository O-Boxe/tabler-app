<script lang="ts">
  interface Props { formatting: { bold: boolean | null; italic: boolean | null; underline: boolean | null; fontSize: string | number | null } | null; disabled: boolean; onToggleStyle: (style: "bold" | "italic" | "underline") => void; onFontSizeChange: (size: string | number) => void; }
  let { formatting, disabled, onToggleStyle, onFontSizeChange }: Props = $props();
  const sizes = [10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48];
</script>

<div class="rich-text-toolbar" role="toolbar" aria-label="Mise en forme du texte">
  <select
    aria-label="Taille du texte"
    value={formatting?.fontSize ?? 16}
    disabled={disabled || !formatting}
    onchange={(event) => onFontSizeChange(Number(event.currentTarget.value))}
    onmousedown={(event) => event.stopPropagation()}
  >
    {#each sizes as size}
      <option value={size}>{size}px</option>
    {/each}
  </select>
  <span class="separator"></span>
  <button type="button" aria-label="Gras" aria-pressed={formatting?.bold === true} disabled={disabled || !formatting} onclick={() => onToggleStyle("bold")} onmousedown={(event) => event.preventDefault()}><strong>B</strong></button>
  <button type="button" aria-label="Italique" aria-pressed={formatting?.italic === true} disabled={disabled || !formatting} onclick={() => onToggleStyle("italic")} onmousedown={(event) => event.preventDefault()}><em>I</em></button>
  <button type="button" aria-label="Souligné" aria-pressed={formatting?.underline === true} disabled={disabled || !formatting} onclick={() => onToggleStyle("underline")} onmousedown={(event) => event.preventDefault()}><span class="underline">U</span></button>
</div>

<style>
  .rich-text-toolbar {
    display: flex;
    align-items: center;
    gap: 4px;
    width: fit-content;
    max-width: 100%;
    margin-bottom: 8px;
    padding: 4px;
    border: 1px solid hsl(var(--border));
    border-radius: 8px;
    background: hsl(var(--background));
  }
  select, button {
    height: 30px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: inherit;
    font: inherit;
  }
  select { min-width: 72px; padding: 0 6px; font-size: 12px; }
  button { display: grid; width: 30px; place-items: center; font-size: 14px; cursor: pointer; }
  button:hover:not(:disabled), button[aria-pressed="true"] { background: hsl(var(--accent)); color: hsl(var(--accent-foreground)); }
  button:disabled, select:disabled { opacity: .4; cursor: not-allowed; }
  .separator { width: 1px; height: 18px; margin: 0 3px; background: hsl(var(--border)); }
  .underline { text-decoration: underline; text-underline-offset: 3px; }
</style>
