<script lang="ts">
  let { value, color, onValueChange }: { value: number; color: string; onValueChange: (value: number) => void } = $props();
</script>

<div class="space-y-1">
  <div class="flex items-center justify-between">
    <span class="text-xs font-medium">Opacité</span>
    <span class="text-[11px] text-muted-foreground tabular-nums">{Math.round(value * 100)}%</span>
  </div>
  <div class="rounded-full p-px" style="background: repeating-conic-gradient(#bbb 0% 25%, white 0% 50%) 50% / 8px 8px">
    <input
      aria-label="Opacité"
      class="h-3 w-full cursor-pointer appearance-none rounded-full"
      type="range"
      min="0"
      max="1"
      step="0.01"
      value={value}
      oninput={(event) => onValueChange(Number(event.currentTarget.value))}
      style="background: linear-gradient(to right, transparent, {color})"
    />
  </div>
</div>

<style>
  input[type='range']::-webkit-slider-thumb {
    width: 14px;
    height: 14px;
    appearance: none;
    border: 2px solid white;
    border-radius: 9999px;
    background: hsl(var(--foreground));
    box-shadow: 0 0 0 1px rgb(0 0 0 / 25%);
  }
  input[type='range']::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border: 2px solid white;
    border-radius: 9999px;
    background: hsl(var(--foreground));
    box-shadow: 0 0 0 1px rgb(0 0 0 / 25%);
  }
</style>
