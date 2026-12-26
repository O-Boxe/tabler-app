<script lang="ts">
  let { value, onValueChange }: { value: number; onValueChange: (value: number) => void } = $props();
</script>

<div class="space-y-1">
  <div class="flex items-center justify-between">
    <span class="text-xs font-medium">Teinte</span>
    <span class="text-[11px] text-muted-foreground tabular-nums">{Math.round(value)}°</span>
  </div>
  <input
    aria-label="Teinte"
    class="h-3 w-full cursor-pointer appearance-none rounded-full border border-black/10"
    type="range"
    min="0"
    max="360"
    value={value}
    oninput={(event) => onValueChange(Number(event.currentTarget.value))}
    style="background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
  />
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
