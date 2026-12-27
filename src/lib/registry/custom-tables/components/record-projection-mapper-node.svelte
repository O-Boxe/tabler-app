<script lang="ts">
	import { Braces, ChevronDown, ChevronRight, ListTree } from '@lucide/svelte';
	import RecordProjectionMapperNode from './record-projection-mapper-node.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';

	type ProjectionConfig = Record<string, unknown> | unknown[];
	type FieldOption = { value: string; label: string };

	let {
		value,
		fields,
		prefix = '',
		depth = 0,
		onChange
	}: {
		value: unknown;
		fields: CustomTableField[];
		prefix?: string;
		depth?: number;
		onChange: (value: unknown) => void;
	} = $props();

	const isArray = $derived(Array.isArray(value));
	const isObject = $derived(typeof value === 'object' && value !== null && !Array.isArray(value));
	const entries = $derived(
		isArray
			? (value as unknown[]).map((item, index) => [String(index), item] as const)
			: isObject
				? Object.entries(value as Record<string, unknown>)
				: []
	);
	const options = $derived(buildOptions(fields, prefix));
	let expanded = $state(true);

	function buildOptions(sourceFields: CustomTableField[], pathPrefix = '', level = 0): FieldOption[] {
		if (level > 12) return [];
		const result: FieldOption[] = [];
		for (const field of sourceFields) {
			const path = pathPrefix ? `${pathPrefix}.${field.normalized_name}` : field.normalized_name;
			if (field.field_type === 'relation' || field.field_type === 'relation_multiple') continue;
			result.push({ value: path, label: path });
		}
		return result;
	}

	function getRelationScope(key: string) {
		const relationField = fields.find(
			(field) => field.normalized_name === key &&
				(field.field_type === 'relation' || field.field_type === 'relation_multiple')
		);
		if (!relationField) return null;
		const type = customTableFieldTypes.get(relationField.field_type);
		const childFields = type?.getChildFields?.(relationField.props ?? type.defaultConfig()) ?? [];
		return {
			fields: childFields,
			prefix: prefix ? `${prefix}.${relationField.normalized_name}` : relationField.normalized_name
		};
	}

	function updateEntry(index: number, nextValue: unknown) {
		if (isArray) {
			const next = [...(value as unknown[])];
			next[index] = nextValue;
			onChange(next);
			return;
		}
		const next = { ...(value as Record<string, unknown>) };
		const key = entries[index]?.[0];
		next[key] = nextValue;
		onChange(next);
	}
</script>

{#if value === null || typeof value === 'string'}
	<div class="flex min-w-0 flex-wrap items-center gap-3 rounded-lg border bg-background px-3 py-2">
		<div class="min-w-0 flex-1">
			<p class="truncate text-xs font-medium">{typeof value === 'string' ? value : 'Champ à associer'}</p>
			<p class="text-[11px] text-muted-foreground">{typeof value === 'string' ? 'Association actuelle' : 'Aucune association'}</p>
		</div>
		<div class="w-full min-w-48 sm:w-64">
			<Select.Root
				type="single"
				value={typeof value === 'string' ? value : undefined}
				items={options}
				onValueChange={(next) => onChange(next || null)}
			>
				<Select.Trigger class="h-9 w-full text-xs">
					<Select.Value placeholder="Sélectionner un champ…" />
				</Select.Trigger>
				<Select.Content class="p-1">
					<Select.Group>
						<Select.Label>Champs disponibles</Select.Label>
						{#if options.length === 0}
							<div class="px-2 py-3 text-xs text-muted-foreground">Aucun champ disponible dans cette table.</div>
					{:else}
						{#each options as option (option.value)}
							<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
						{/each}
					{/if}
					</Select.Group>
				</Select.Content>
			</Select.Root>
		</div>
	</div>
{:else if isObject || isArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				{#if isArray}<ListTree class="size-4 shrink-0 text-muted-foreground" />{:else}<Braces class="size-4 shrink-0 text-muted-foreground" />{/if}
				<span class="text-xs font-medium">{isArray ? 'Élément de tableau' : 'Objet'}</span>
				<span class="text-[11px] text-muted-foreground">{entries.length} propriété{entries.length > 1 ? 's' : ''}</span>
			</button>
		</div>
		{#if expanded}
			<div class="space-y-2 border-s-2 border-dashed ps-3">
				{#each entries as [key, child], index (key)}
					{@const childScope = !isArray && (typeof child === 'object' && child !== null) ? getRelationScope(key) : null}
					<div class="space-y-1">
						{#if !isArray}
							<p class="px-1 text-xs font-semibold text-foreground">{key}</p>
						{/if}
						{#if !isArray && (typeof child === 'object' && child !== null) && !childScope}
							<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
								Impossible de déterminer la relation source pour « {key} ». La clé doit correspondre au nom normalisé d'un champ relation de la table courante.
							</div>
						{:else}
							<RecordProjectionMapperNode
								value={child}
								fields={childScope?.fields ?? fields}
								prefix={childScope?.prefix ?? prefix}
								depth={depth + 1}
								onChange={(next) => updateEntry(index, next)}
							/>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
		Valeur non prise en charge dans la configuration.
	</div>
{/if}
