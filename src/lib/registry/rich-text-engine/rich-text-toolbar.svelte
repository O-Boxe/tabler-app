<script lang="ts">
  import { Button } from "#lib/components/ui/button";
  import {
    Popover,
    PopoverContent,
    PopoverTrigger
  } from "#lib/components/ui/popover";
  import ColorPicker from "#lib/registry/pdf-editor/components/color-picker/color-picker.svelte";
  import { Bold, Italic, Underline, Strikethrough, RemoveFormatting, ChevronDown } from "@lucide/svelte";

  interface Props {
    scaleMultiplier?: string | number;
    orientation?: "horizontal" | "vertical";
    formatting: {
      bold: boolean | null;
      italic: boolean | null;
      underline: boolean | null;
      strikethrough: boolean | null;
      fontSize: string | number | null;
      lineHeight: string | number | null;
      fontFamily: string | null;
      color: string | null;
    } | null;
    disabled: boolean;
    onToggleStyle: (style: "bold" | "italic" | "underline" | "strikethrough") => void;
    onClearFormatting: () => void;
    onFontSizeChange: (size: string | number) => void;
    onLineHeightChange: (height: string | number) => void;
    onFontFamilyChange: (family: string) => void;
    onTextColorChange: (color: string) => void;
  }

  let {
    scaleMultiplier = 1,
    orientation = "horizontal",
    formatting,
    disabled,
    onToggleStyle,
    onClearFormatting,
    onFontSizeChange,
    onLineHeightChange,
    onFontFamilyChange,
    onTextColorChange
  }: Props = $props();

  const sizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];
  const fontFamilies = ["Arial", "Inter", "Georgia", "Times New Roman", "Courier New", "Verdana"];
  let activePopover = $state<"font-family" | "font-size" | "color" | null>(null);
  const selectedColor = $derived(formatting?.color ?? "#000000");
  const selectedFontSize = $derived(String(Number.parseFloat(String(formatting?.fontSize ?? 16)) || 16));
  const selectedFontFamily = $derived(formatting?.fontFamily ?? "Arial");
  const selectedLineHeight = $derived(String(Number.parseFloat(String(formatting?.lineHeight ?? formatting?.fontSize ?? 14)) || 14));
</script>

<div class={orientation === "vertical" ? "flex w-full min-w-0 flex-col items-stretch gap-1 rounded-md border bg-background p-1" : "flex w-fit max-w-full min-w-max items-center gap-0.5 rounded-md border bg-background p-1"} role="toolbar" aria-label="Mise en forme du texte" onpointerdown={(event) => { if (!(event.target instanceof HTMLInputElement)) event.preventDefault(); }}>
  <div class={orientation === "vertical" ? "flex min-w-0 flex-col gap-1" : "flex items-center gap-0.5"}>
    <Popover
      open={activePopover === "font-family"}
      onOpenChange={(open) => { activePopover = open ? "font-family" : null; }}
    >
      <PopoverTrigger
        class={["inline-flex h-6 items-center justify-between rounded-sm border-0 bg-transparent px-2 text-xs shadow-none outline-none hover:bg-muted focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50", orientation === "vertical" ? "w-full" : "w-[142px]"].join(" ")}
        disabled={disabled}
        aria-label="Police de caractères"
        data-rich-text-toolbar-overlay
      >
        <span class="truncate" style="font-family: {selectedFontFamily}">{selectedFontFamily}</span>
        <ChevronDown class="ml-1 size-3 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent data-rich-text-toolbar-overlay class="w-40 p-1" side={orientation === "vertical" ? "right" : "bottom"} align="start">
        <div class="flex flex-col">
          {#each fontFamilies as family}
            <button
              type="button"
              class="flex h-8 items-center justify-between rounded-sm px-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
              class:bg-accent={selectedFontFamily === family}
              aria-pressed={selectedFontFamily === family}
              style="font-family: {family}"
              onclick={() => {
                onFontFamilyChange(family);
                activePopover = null;
              }}
            >
              <span>{family}</span>
              {#if selectedFontFamily === family}
                <span class="text-xs text-muted-foreground">✓</span>
              {/if}
            </button>
          {/each}
        </div>
      </PopoverContent>
    </Popover>
  </div>
  <div class={orientation === "vertical" ? "my-0.5 h-px w-full bg-border" : "mx-0.5 h-4 w-px bg-border"}></div>
    <Popover
    open={activePopover === "font-size"}
    onOpenChange={(open) => { activePopover = open ? "font-size" : null; }}
  >
    <PopoverTrigger
      class={["inline-flex h-6 items-center justify-between rounded-sm border-0 bg-transparent px-2 text-xs shadow-none outline-none hover:bg-muted focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50", orientation === "vertical" ? "w-full" : "w-[72px]"].join(" ")}
      disabled={disabled}
      aria-label="Taille de police"
      data-rich-text-toolbar-overlay
    >
      <span>{selectedFontSize} px</span>
      <ChevronDown class="size-3 text-muted-foreground" />
    </PopoverTrigger>
    <PopoverContent data-rich-text-toolbar-overlay class="w-24 p-1" side={orientation === "vertical" ? "right" : "bottom"} align="start">
      <div class="flex max-h-56 flex-col overflow-y-auto">
        {#each sizes as size}
          <button
            type="button"
            class="flex h-7 items-center justify-between rounded-sm px-2 text-xs hover:bg-accent hover:text-accent-foreground"
            class:bg-accent={selectedFontSize === String(size)}
            aria-pressed={selectedFontSize === String(size)}
            onclick={() => {
              onFontSizeChange(size);
              activePopover = null;
            }}
          >
            <span>{size} px</span>
            {#if selectedFontSize === String(size)}
              <span class="text-[10px] text-muted-foreground">✓</span>
            {/if}
          </button>
        {/each}
      </div>
    </PopoverContent>
  </Popover>
  <div class={orientation === "vertical" ? "my-0.5 h-px w-full bg-border" : "mx-0.5 h-4 w-px bg-border"}></div>
  <label class={orientation === "vertical" ? "flex h-7 w-full items-center justify-between gap-2 rounded-sm px-2 text-xs text-muted-foreground" : "flex h-6 items-center gap-1 rounded-sm px-1 text-xs text-muted-foreground"} title="Hauteur de ligne">
    <span class="shrink-0">Interligne</span>
    <input
      type="number"
      min="1"
      max="200"
      step="0.5"
      value={selectedLineHeight}
      aria-label="Hauteur de ligne en pixels"
      disabled={disabled}
      class="h-6 w-[54px] min-w-0 rounded-sm border border-input bg-background px-1 text-center text-xs text-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
      onpointerdown={(event) => event.stopPropagation()}
      onchange={(event) => onLineHeightChange(event.currentTarget.value)}
    />
    <span>px</span>
  </label>
  <div class={orientation === "vertical" ? "my-0.5 h-px w-full bg-border" : "mx-0.5 h-4 w-px bg-border"}></div>
  <div class={orientation === "vertical" ? "flex w-full items-center justify-between gap-1" : "contents"}>
  <Button
    type="button"
    variant="ghost"
    size="icon-xs"
    class={formatting?.bold === true ? "bg-muted" : ""}
    aria-label="Gras"
    aria-pressed={formatting?.bold === true}
    disabled={disabled}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => onToggleStyle("bold")}
  ><Bold class="size-3.5" /></Button>
  <Button
    type="button"
    variant="ghost"
    size="icon-xs"
    class={formatting?.italic === true ? "bg-muted" : ""}
    aria-label="Italique"
    aria-pressed={formatting?.italic === true}
    disabled={disabled}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => onToggleStyle("italic")}
  ><Italic class="size-3.5" /></Button>
  <Button
    type="button"
    variant="ghost"
    size="icon-xs"
    class={formatting?.underline === true ? "bg-muted" : ""}
    aria-label="Souligné"
    aria-pressed={formatting?.underline === true}
    disabled={disabled}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => onToggleStyle("underline")}
  ><Underline class="size-3.5" /></Button>
  <Button
    type="button"
    variant="ghost"
    size="icon-xs"
    class={formatting?.strikethrough === true ? "bg-muted" : ""}
    aria-label="Barré"
    aria-pressed={formatting?.strikethrough === true}
    title="Barré"
    disabled={disabled}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => onToggleStyle("strikethrough")}
  ><Strikethrough class="size-3.5" /></Button>
  <Button
    type="button"
    variant="ghost"
    size="icon-xs"
    aria-label="Effacer la mise en forme"
    title="Effacer la mise en forme"
    disabled={disabled}
    onmousedown={(event) => event.preventDefault()}
    onclick={onClearFormatting}
  ><RemoveFormatting class="size-3.5" /></Button>
  <Popover
    open={activePopover === "color"}
    onOpenChange={(open) => { activePopover = open ? "color" : null; }}
  >
    <PopoverTrigger
      class="text-color-trigger relative inline-flex size-6 items-center justify-center rounded-md text-sm font-semibold hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
      style="--text-color: {selectedColor}"
      aria-label="Couleur du texte"
      disabled={disabled}
      onmousedown={(event) => event.preventDefault()}
    />
    <PopoverContent data-rich-text-toolbar-overlay class="w-64 p-3" side={orientation === "vertical" ? "right" : "bottom"} align="start">
      <div class="mb-2 flex items-center justify-between">
        <span class="text-xs font-medium">Couleur du texte</span>
        <span class="font-mono text-[10px] text-muted-foreground">{selectedColor.toUpperCase()}</span>
      </div>
      <ColorPicker value={selectedColor} onValueChange={onTextColorChange} />
    </PopoverContent>
  </Popover>
  </div>
</div>

<style>
  :global(.text-color-trigger::before) {
    content: "A";
  }

  :global(.text-color-trigger::after) {
    position: absolute;
    bottom: 4px;
    left: 50%;
    width: 16px;
    height: 3px;
    border: 1px solid rgb(0 0 0 / 12%);
    border-radius: 9999px;
    background: var(--text-color);
    content: "";
    transform: translateX(-50%);
  }
</style>
