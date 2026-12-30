<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
  } from "$lib/components/ui/select";

  interface Props {
    formatting: { bold: boolean | null; italic: boolean | null; underline: boolean | null; fontSize: string | number | null } | null;
    disabled: boolean;
    onToggleStyle: (style: "bold" | "italic" | "underline") => void;
    onFontSizeChange: (size: string | number) => void;
  }

  let { formatting, disabled, onToggleStyle, onFontSizeChange }: Props = $props();
  const sizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];
</script>

<div class="flex w-fit max-w-full items-center gap-1 rounded-lg border bg-background p-1" role="toolbar" aria-label="Mise en forme du texte">
  <Select
    value={String(Number.parseFloat(String(formatting?.fontSize ?? 16)) || 16)}
    onValueChange={(value) => onFontSizeChange(Number(value))}
    disabled={disabled || !formatting}
  >
    <SelectTrigger class="h-8 w-[82px] border-0 bg-transparent shadow-none focus:ring-0">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {#each sizes as size}
        <SelectItem value={String(size)}>{size} px</SelectItem>
      {/each}
    </SelectContent>
  </Select>
  <div class="mx-1 h-5 w-px bg-border"></div>
  <Button
    type="button"
    variant="ghost"
    size="icon-sm"
    class={formatting?.bold === true ? "bg-muted" : ""}
    aria-label="Gras"
    aria-pressed={formatting?.bold === true}
    disabled={disabled || !formatting}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => onToggleStyle("bold")}
  ><span class="font-bold">B</span></Button>
  <Button
    type="button"
    variant="ghost"
    size="icon-sm"
    class={formatting?.italic === true ? "bg-muted" : ""}
    aria-label="Italique"
    aria-pressed={formatting?.italic === true}
    disabled={disabled || !formatting}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => onToggleStyle("italic")}
  ><span class="italic">I</span></Button>
  <Button
    type="button"
    variant="ghost"
    size="icon-sm"
    class={formatting?.underline === true ? "bg-muted" : ""}
    aria-label="Souligné"
    aria-pressed={formatting?.underline === true}
    disabled={disabled || !formatting}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => onToggleStyle("underline")}
  ><span class="underline underline-offset-2">U</span></Button>
</div>
