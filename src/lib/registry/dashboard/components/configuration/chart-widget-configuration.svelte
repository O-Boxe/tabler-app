<script lang="ts">
  import * as Select from '#lib/components/ui/select/index.js';
  let { frequency = $bindable(), onFrequencyChange, disabled = false }: {
    frequency: 'day' | 'month' | 'year';
    onFrequencyChange: (value: 'day' | 'month' | 'year') => void;
    disabled?: boolean;
  } = $props();
  const frequencies = [
    { value: 'day', label: 'Jour' },
    { value: 'month', label: 'Mois' },
    { value: 'year', label: 'Année' }
  ] as const;
</script>

<section class="space-y-2">
  <label class="text-sm font-medium">Fréquence du graphique</label>
  <Select.Root type="single" items={frequencies.map((item) => ({ value: item.value, label: item.label }))} value={frequency} onValueChange={(value) => onFrequencyChange(value as typeof frequency)} {disabled}>
    <Select.Trigger class="w-full"><Select.Value placeholder="Fréquence" /></Select.Trigger>
    <Select.Content>
      {#each frequencies as item (item.value)}
        <Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
      {/each}
    </Select.Content>
  </Select.Root>
  <p class="text-xs text-muted-foreground">Les données seront regroupées par {frequency === 'day' ? 'jour' : frequency === 'month' ? 'mois' : 'année'}.</p>
</section>
