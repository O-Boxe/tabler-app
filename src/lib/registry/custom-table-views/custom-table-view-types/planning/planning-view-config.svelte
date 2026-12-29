<script lang="ts">
	import Label from '#lib/components/ui/label/label.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	let { table, value = {}, onChange } = $props();
	const fields = $derived(table?.custom_fields?.filter((field) => field.field_type === 'date_time') ?? []);
	const start = $derived(String(value.start_field ?? ''));
	const end = $derived(String(value.end_field ?? ''));
	const orientation = $derived(String(value.orientation ?? 'horizontal'));
</script>
<div class="grid gap-3 sm:grid-cols-2">
	<div class="space-y-2">
		<Label>Champ de début</Label>
		<Select.Root type="single" value={start} onValueChange={(start_field) => onChange({ ...value, start_field })}>
			<Select.Trigger class="w-full">{fields.find((field) => field.uuid === start)?.name ?? 'Date et heure de début'}</Select.Trigger>
			<Select.Content>{#each fields as field (field.uuid)}<Select.Item value={field.uuid} disabled={field.uuid === end}>{field.name}</Select.Item>{/each}</Select.Content>
		</Select.Root>
	</div>
	<div class="space-y-2">
		<Label>Champ de fin</Label>
		<Select.Root type="single" value={end} onValueChange={(end_field) => onChange({ ...value, end_field })}>
			<Select.Trigger class="w-full">{fields.find((field) => field.uuid === end)?.name ?? 'Date et heure de fin'}</Select.Trigger>
			<Select.Content>{#each fields as field (field.uuid)}<Select.Item value={field.uuid} disabled={field.uuid === start}>{field.name}</Select.Item>{/each}</Select.Content>
		</Select.Root>
	</div>
	<div class="space-y-2 sm:col-span-2">
		<Label>Orientation</Label>
		<Select.Root type="single" value={orientation} onValueChange={(orientation) => onChange({ ...value, orientation })}>
			<Select.Trigger class="w-full">{orientation === 'horizontal' ? 'Horizontale' : 'Verticale'}</Select.Trigger>
			<Select.Content><Select.Item value="horizontal">Horizontale</Select.Item><Select.Item value="vertical">Verticale</Select.Item></Select.Content>
		</Select.Root>
	</div>
</div>
{#if fields.length < 2}<p class="text-xs text-muted-foreground">Le planning nécessite deux champs Date et heure distincts.</p>{/if}
