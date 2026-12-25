<script lang="ts">
  import * as Select from '#lib/components/ui/select/index.js';
  let { frequency, onFrequencyChange, disabled = false }: {
    frequency: 'day' | 'month' | 'year';
    onFrequencyChange: (value: 'day' | 'month' | 'year') => void;
    disabled?: boolean;
  } = $props();
</script>

<section class="space-y-2">
  <label class="text-sm font-medium">Période de référence</label>
  <Select.Root type="single" items={[{ value: "day", label: "Jour" }, { value: "month", label: "Mois" }, { value: "year", label: "Année" }]} value={frequency} onValueChange={(value) => onFrequencyChange(value as typeof frequency)} {disabled}>
    <Select.Trigger class="w-full"><Select.Value placeholder="Période" /></Select.Trigger>
    <Select.Content>
      <Select.Item value="day" label="Jour">Jour</Select.Item>
      <Select.Item value="month" label="Mois">Mois</Select.Item>
      <Select.Item value="year" label="Année">Année</Select.Item>
    </Select.Content>
  </Select.Root>
  <p class="text-xs text-muted-foreground">Les calculs restent globaux ; cette période sert à déterminer la valeur de référence affichée.</p>
</section>
