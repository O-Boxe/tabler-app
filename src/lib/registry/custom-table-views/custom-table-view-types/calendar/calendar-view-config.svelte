<script lang="ts">
	import Label from '#lib/components/ui/label/label.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	let { table, value = {}, onChange } = $props();
	const fields = $derived(table?.custom_fields?.filter((field) => field.field_type === 'date' || field.field_type === 'date_time') ?? []);
	const selected = $derived(String(value.date_field ?? ''));
</script>
<div class="space-y-2">
	<Label>Champ de date</Label>
	<Select.Root type="single" value={selected} onValueChange={(date_field) => onChange({ ...value, date_field })}>
		<Select.Trigger class="w-full">{fields.find((field) => field.uuid === selected)?.name ?? 'Choisir un champ Date ou Date et heure'}</Select.Trigger>
		<Select.Content>{#each fields as field (field.uuid)}<Select.Item value={field.uuid}>{field.name} · {field.field_type === 'date_time' ? 'Date et heure' : 'Date'}</Select.Item>{/each}</Select.Content>
	</Select.Root>
	{#if !fields.length}<p class="text-xs text-muted-foreground">Ajoutez un champ Date ou Date et heure à cette table.</p>{/if}
</div>
