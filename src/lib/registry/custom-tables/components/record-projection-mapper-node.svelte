<script lang="ts">
	import { Braces, ChevronDown, ChevronRight, ListTree } from '@lucide/svelte';
	import RecordProjectionMapperNode from './record-projection-mapper-node.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';

	type FieldOption = { value: string; label: string };

	let {
		value,
		fields,
		prefix = '',
		path = '
	}: {
		value: unknown;
		fields: CustomTableField[];
		prefix?: string;
		path?: string;
		relationBindings: Record<string, string>;
		onRelationBindingChange: (path: string, relation: string | null) => void;
		depth?: number;
		onChange: (value: unknown) => void;
	} = $props();

	const isArray = $derived(Array.isArray(value));
	const isObject = $derived(typeof value === 'object' && value !== null && !Array.isArray(value));
	const relationArray = $derived(isArray);
	const selectedRelationName = $derived(relationBindings[path] ?? null);
	const selectedRelation = $derived(
		selectedRelationName
			? fields.find(
					(field) =>
						field.normalized_name === selectedRelationName &&
						field.field_type === 'relation_multiple'
				)
			: undefined
	);
	const selectedRelationFields = $derived(getChildFields(selectedRelation));
	const relationOptions = $derived(
		fields
			.filter((field) => field.field_type === 'relation_multiple')
			.map((field) => ({ value: field.normalized_name, label: field.name }))
	);
	const entries = $derived(
		isArray
			? (value as unknown[]).map((item, index) => [String(index), item] as const)
			: isObject
				? Object.entries(value as Record<string, unknown>)
				: []
	);
	const options = $derived(buildOptions(fields, prefix));
	let expanded = $state(true);

	function getChildFields(field?: CustomTableField) {
		if (!field) return [];
		const type = customTableFieldTypes.get(field.field_type);
		return type?.getChildFields?.(field.props ?? type.defaultConfig()) ?? [];
	}

	function buildOptions(sourceFields: CustomTableField[], pathPrefix = ''): FieldOption[] {
		return sourceFields
			.filter((field) => field.field_type !== 'relation' && field.field_type !== 'relation_multiple')
			.map((field) => {
				const path = pathPrefix ? `${pathPrefix}.${field.normalized_name}` : field.normalized_name;
				return { value: path, label: path };
			});
	}

	function getRelationScope(key: string) {
		const relationField = fields.find(
			(field) =>
				field.normalized_name === key &&
				(field.field_type === 'relation' || field.field_type === 'relation_multiple')
		);
		if (!relationField) return null;
		return {
			fields: getChildFields(relationField),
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

	function updateRelation(nextRelation: string | null) {
		onRelationBindingChange(path, nextRelation);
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
{:else if relationArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				<ListTree class="size-4 shrink-0 text-muted-foreground" />
				<span class="text-xs font-medium">Tableau</span>
				<span class="text-[11px] text-muted-foreground">Relation multiple</span>
			</button>
			<div class="w-full sm:w-64">
				<Select.Root
					type="single"
					value={selectedRelationName ?? undefined}
					items={relationOptions}
					onValueChange={(next) => updateRelation(next || null)}
				>
					<Select.Trigger class="h-9 w-full bg-background text-xs">
						<Select.Value placeholder="Sélectionner une relation…" />
					</Select.Trigger>
					<Select.Content class="p-1">
						<Select.Group>
							<Select.Label>Relations multiples disponibles</Select.Label>
							{#if relationOptions.length === 0}
								<div class="px-2 py-3 text-xs text-muted-foreground">Aucune relation multiple dans cette table.</div>
							{:else}
								{#each relationOptions as option (option.value)}
									<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
								{/each}
							{/if}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>
		</div>
		{#if expanded}
			{#if !selectedRelation}
				<div class="rounded-md border border-dashed px-3 py-3 text-xs text-muted-foreground">
					Sélectionnez une relation multiple pour configurer les éléments de ce tableau.
				</div>
			{:else}
				<div class="border-s-2 border-dashed ps-3">
					<RecordProjectionMapperNode
						value={value}
						fields={selectedRelationFields}
						prefix={prefix ? `${prefix}.${selectedRelation.normalized_name}` : selectedRelation.normalized_name}
						path={path}
						relationBindings={relationBindings}
						onRelationBindingChange={onRelationBindingChange}
						depth={depth + 1}
						onChange={(next) => onChange(next)}
					/>
				</div>
			{/if}
		{/if}
	</div>
{:else if isObject || isArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				{#if isArray}<ListTree class="size-4 shrink-0 text-muted-foreground" />{:else}<Braces class="size-4 shrink-0 text-muted-foreground" />{/if}
				<span class="text-xs font-medium">{isArray ? 'Éléments du tableau' : 'Objet'}</span>
				<span class="text-[11px] text-muted-foreground">{entries.length} propriété{entries.length > 1 ? 's' : ''}</span>
			</button>
		</div>
		{#if expanded}
			<div class="space-y-2 border-s-2 border-dashed ps-3">
				{#each entries as [key, child], index (key)}
					{@const childIsObject = typeof child === 'object' && child !== null}
					{@const childIsRelationArray = Array.isArray(child)}
					{@const childScope = !isArray && childIsObject ? getRelationScope(key) : null}
					<div class="space-y-1">
						{#if !isArray}
							<p class="px-1 text-xs font-semibold text-foreground">{key}</p>
						{/if}
						{#if !isArray && childIsObject && !childScope}
							<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
								Impossible de déterminer la relation source pour « {key} ». Associez les objets imbriqués à une relation de la table courante.
							</div>
						{:else}
							<RecordProjectionMapperNode
								value={child}
								fields={childScope?.fields ?? fields}
								prefix={childScope?.prefix ?? prefix}
								path={isArray ? `${path}[${key}]` : `${path}.${key}`}
								relationBindings={relationBindings}
								onRelationBindingChange={onRelationBindingChange}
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
,
		relationBindings,
		onRelationBindingChange,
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
	const relationArray = $derived(
		isArray ||
			(isObject &&
				Array.isArray((value as Record<string, unknown>).items) &&
				('$relation' in (value as Record<string, unknown>)))
	);
	const relationArrayValue = $derived(
		relationArray
			? isArray
				? { $relation: null as string | null, items: value as unknown[] }
				: (value as { $relation: string | null; items: unknown[] })
			: null
	);
	const selectedRelation = $derived(
		relationArrayValue?.$relation
			? fields.find(
					(field) =>
						field.normalized_name === relationArrayValue.$relation &&
						field.field_type === 'relation_multiple'
				)
			: undefined
	);
	const selectedRelationFields = $derived(getChildFields(selectedRelation));
	const relationOptions = $derived(
		fields
			.filter((field) => field.field_type === 'relation_multiple')
			.map((field) => ({ value: field.normalized_name, label: field.name }))
	);
	const entries = $derived(
		isArray
			? (value as unknown[]).map((item, index) => [String(index), item] as const)
			: isObject && !relationArray
				? Object.entries(value as Record<string, unknown>)
				: []
	);
	const options = $derived(buildOptions(fields, prefix));
	let expanded = $state(true);

	function getChildFields(field?: CustomTableField) {
		if (!field) return [];
		const type = customTableFieldTypes.get(field.field_type);
		return type?.getChildFields?.(field.props ?? type.defaultConfig()) ?? [];
	}

	function buildOptions(sourceFields: CustomTableField[], pathPrefix = ''): FieldOption[] {
		return sourceFields
			.filter((field) => field.field_type !== 'relation' && field.field_type !== 'relation_multiple')
			.map((field) => {
				const path = pathPrefix ? `${pathPrefix}.${field.normalized_name}` : field.normalized_name;
				return { value: path, label: path };
			});
	}

	function getRelationScope(key: string) {
		const relationField = fields.find(
			(field) =>
				field.normalized_name === key &&
				(field.field_type === 'relation' || field.field_type === 'relation_multiple')
		);
		if (!relationField) return null;
		return {
			fields: getChildFields(relationField),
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

	function updateRelation(nextRelation: string | null) {
		if (!relationArrayValue) return;
		onChange({ ...relationArrayValue, $relation: nextRelation });
	}

	function updateItems(nextItems: unknown[]) {
		if (!relationArrayValue) return;
		onChange({ ...relationArrayValue, items: nextItems });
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
{:else if relationArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				<ListTree class="size-4 shrink-0 text-muted-foreground" />
				<span class="text-xs font-medium">Tableau</span>
				<span class="text-[11px] text-muted-foreground">Relation multiple</span>
			</button>
			<div class="w-full sm:w-64">
				<Select.Root
					type="single"
					value={relationArrayValue?.$relation ?? undefined}
					items={relationOptions}
					onValueChange={(next) => updateRelation(next || null)}
				>
					<Select.Trigger class="h-9 w-full bg-background text-xs">
						<Select.Value placeholder="Sélectionner une relation…" />
					</Select.Trigger>
					<Select.Content class="p-1">
						<Select.Group>
							<Select.Label>Relations multiples disponibles</Select.Label>
							{#if relationOptions.length === 0}
								<div class="px-2 py-3 text-xs text-muted-foreground">Aucune relation multiple dans cette table.</div>
							{:else}
								{#each relationOptions as option (option.value)}
									<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
								{/each}
							{/if}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>
		</div>
		{#if expanded}
			{#if !selectedRelation}
				<div class="rounded-md border border-dashed px-3 py-3 text-xs text-muted-foreground">
					Sélectionnez une relation multiple pour configurer les éléments de ce tableau.
				</div>
			{:else}
				<div class="border-s-2 border-dashed ps-3">
					<RecordProjectionMapperNode
						value={relationArrayValue?.items ?? []}
						fields={selectedRelationFields}
						prefix={prefix ? `${prefix}.${selectedRelation.normalized_name}` : selectedRelation.normalized_name}
						depth={depth + 1}
						onChange={(next) => updateItems(next as unknown[])}
					/>
				</div>
			{/if}
		{/if}
	</div>
{:else if isObject || isArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				{#if isArray}<ListTree class="size-4 shrink-0 text-muted-foreground" />{:else}<Braces class="size-4 shrink-0 text-muted-foreground" />{/if}
				<span class="text-xs font-medium">{isArray ? 'Éléments du tableau' : 'Objet'}</span>
				<span class="text-[11px] text-muted-foreground">{entries.length} propriété{entries.length > 1 ? 's' : ''}</span>
			</button>
		</div>
		{#if expanded}
			<div class="space-y-2 border-s-2 border-dashed ps-3">
				{#each entries as [key, child], index (key)}
					{@const childIsObject = typeof child === 'object' && child !== null}
					{@const childIsRelationArray = Array.isArray(child) || (childIsObject && 'items' in child && '$relation' in child)}
					{@const childScope = !isArray && childIsObject && !childIsRelationArray ? getRelationScope(key) : null}
					<div class="space-y-1">
						{#if !isArray}
							<p class="px-1 text-xs font-semibold text-foreground">{key}</p>
						{/if}
						{#if !isArray && childIsObject && !childIsRelationArray && !childScope}
							<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
								Impossible de déterminer la relation source pour « {key} ». Associez les objets imbriqués à une relation de la table courante.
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
