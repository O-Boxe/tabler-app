<script lang="ts">
	import { Braces, Link2 } from '@lucide/svelte';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { customTables } from '../custom-tables-registry';
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
	import RecordProjectionMapperNode from './record-projection-mapper-node.svelte';

	type ProjectionConfig = Record<string, unknown> | unknown[];

	let {
		tableUuid,
		configuration,
		onChange
	}: {
		tableUuid: string;
		configuration: ProjectionConfig;
		onChange?: (configuration: ProjectionConfig) => void;
	} = $props();

	const tables = customTables.selectAll();
	const table = $derived($tables.find((item) => item.uuid === tableUuid));
	const fields = $derived(table?.custom_fields ?? []);

	function buildOptions(sourceFields: CustomTableField[], prefix = '', depth = 0): { value: string; label: string }[] {
		if (depth > 12) return [];
		const result: { value: string; label: string }[] = [];
		for (const field of sourceFields) {
			const path = prefix ? `${prefix}.${field.normalized_name}` : field.normalized_name;
			if (field.field_type !== 'relation' && field.field_type !== 'relation_multiple') {
				result.push({ value: path, label: path });
				continue;
			}
			const type = customTableFieldTypes.get(field.field_type);
			const children = type?.getChildFields?.(field.props ?? type.defaultConfig()) ?? [];
			result.push(...buildOptions(children, path, depth + 1));
		}
		return result;
	}

	const options = $derived(buildOptions(fields));

	function handleChange(next: ProjectionConfig) {
		onChange?.(next);
	}
</script>

<div class="min-w-0 space-y-3">
	<div class="flex items-start gap-3">
		<div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
			<Braces class="size-4" />
		</div>
		<div>
			<h3 class="text-sm font-semibold">Association des champs</h3>
			<p class="mt-0.5 text-xs text-muted-foreground">
				Chaque clé de la configuration est conservée. Associez-lui le champ de la table qui fournira sa valeur.
			</p>
		</div>
	</div>

	{#if !table}
		<div class="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
			Table introuvable. Vérifiez le tableUuid transmis au composant.
		</div>
	{:else}
		<div class="rounded-xl border bg-card p-3">
			<div class="mb-3 flex items-center gap-2 border-b pb-3">
				<Link2 class="size-4 text-muted-foreground" />
				<div>
					<p class="text-xs font-medium">{table.plural_name}</p>
					<p class="text-[11px] text-muted-foreground">Structure à associer</p>
				</div>
			</div>
			<RecordProjectionMapperNode
				value={configuration}
				{options}
				depth={0}
				onChange={handleChange}
			/>
		</div>
	{/if}
</div>
