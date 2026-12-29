<script lang="ts">
	import Label from '#lib/components/ui/label/label.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	let { table, value = {}, onChange } = $props();
	const fields = $derived(table?.custom_fields?.filter((field) => field.field_type === 'select') ?? []);
	const selected = $derived(String(value.select_field ?? ''));
</script>
<div class="space-y-2">
	<Label>Champ de regroupement</Label>
	<Select.Root type="single" value={selected} onValueChange={(select_field) => onChange({ ...value, select_field })}>
		<Select.Trigger class="w-full">{fields.find((field) => field.uuid === selected)?.name ?? 'Choisir un champ Sélection'}</Select.Trigger>
		<Select.Content>{#each fields as field (field.uuid)}<Select.Item value={field.uuid}>{field.name}</Select.Item>{/each}</Select.Content>
	</Select.Root>
	{#if !fields.length}<p class="text-xs text-muted-foreground">Ajoutez un champ de type Sélection à cette table.</p>{/if}
</div>
