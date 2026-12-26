<script lang="ts">
  const colors = [
    '#000000', '#404040', '#737373', '#a3a3a3', '#d4d4d4', '#ffffff',
    '#7f1d1d', '#dc2626', '#f87171', '#fca5a5', '#fef2f2',
    '#7c2d12', '#ea580c', '#fb923c', '#fdba74', '#fff7ed',
    '#713f12', '#ca8a04', '#facc15', '#fde047', '#fefce8',
    '#14532d', '#16a34a', '#4ade80', '#86efac', '#f0fdf4',
    '#164e63', '#0891b2', '#22d3ee', '#67e8f9', '#ecfeff',
    '#1e3a8a', '#2563eb', '#60a5fa', '#93c5fd', '#eff6ff',
    '#581c87', '#9333ea', '#c084fc', '#d8b4fe', '#faf5ff',
    '#831843', '#db2777', '#f472b6', '#f9a8d4', '#fdf2f8'
  ];

  let { value, onSelect }: { value: string; onSelect: (value: string) => void } = $props();
</script>

<div class="space-y-2">
  <span class="text-xs font-medium">Couleurs</span>
  <div class="grid grid-cols-9 gap-1.5">
    {#each colors as color (color)}
      <button
        type="button"
        aria-label={color}
        aria-pressed={value.toLowerCase() === color}
        title={color}
        class="aspect-square rounded-md border border-black/10 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        class:ring-2={value.toLowerCase() === color}
        class:ring-ring={value.toLowerCase() === color}
        style="background-color: {color}"
        onclick={() => onSelect(color)}
      ></button>
    {/each}
  </div>
</div>
