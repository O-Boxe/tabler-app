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
		mode = 'normalized_name',
		prefix = '',
		inheritedOptions = [],
		path = '
		relationBindings,
		onRelationBindingChange,
		depth = 0,
		onChange
	}: {
		value: unknown;
		fields: CustomTableField[];
		mode?: 'uuid' | 'normalized_name';
		prefix?: string;
		inheritedOptions?: FieldOption[];
		path?: string;
		relationBindings: Record<string, string>;
		onRelationBindingChange: (path: string, relation: string | null) => void;
		depth?: number;
		onChange: (value: unknown) => void;
	} = $props();

	const isArray = $derived(Array.isArray(value));
	const isObject = $derived(typeof value === 'object' && value !== null && !Array.isArray(value));
	function collectMappedPaths(node: unknown): string[] {
		if (typeof node === 'string') return [node];
		if (Array.isArray(node)) return node.flatMap(collectMappedPaths);
		if (typeof node === 'object' && node !== null) {
			return Object.values(node as Record<string, unknown>).flatMap(collectMappedPaths);
		}
		return [];
	}

	function inferSelectedRelationName(): string | null {
		if (!Array.isArray(value)) return null;

		const mappedPaths = collectMappedPaths(value);
		const scopePrefix = prefix ? `${prefix}.` : '';

		const inferred = fields.find((field) => {
			if (field.field_type !== 'relation_multiple') return false;
			const identifier = mode === 'uuid' ? field.uuid : field.normalized_name;
			const relationPath = `${scopePrefix}${identifier}`;
			return mappedPaths.some((mappedPath) =>
				mappedPath === relationPath || mappedPath.startsWith(`${relationPath}.`)
			);
		});

		return inferred ? (mode === 'uuid' ? inferred.uuid : inferred.normalized_name) : null;
	}

	const selectedRelationName = $derived(
		relationBindings[path] ?? inferSelectedRelationName()
	);
	const selectedRelation = $derived(
		selectedRelationName
			? fields.find((field) => (mode === 'uuid' ? field.uuid : field.normalized_name) === selectedRelationName && field.field_type === 'relation_multiple')
			: undefined
	);
	const selectedRelationFields = $derived(getChildFields(selectedRelation));
	const relationOptions = $derived(
		fields.filter((field) => field.field_type === 'relation_multiple')
			.map((field) => ({ value: mode === 'uuid' ? field.uuid : field.normalized_name, label: field.name }))
	);
	const entries = $derived(
		isArray
			? (value as unknown[]).map((item, index) => [String(index), item] as const)
			: isObject ? Object.entries(value as Record<string, unknown>) : []
	);
	const options = $derived([...inheritedOptions, ...buildOptions(fields, prefix)]);
	let expanded = $state(true);

	function getChildFields(field?: CustomTableField) {
		if (!field) return [];
		const type = customTableFieldTypes.get(field.field_type);
		return type?.getChildFields?.(field.props ?? type.defaultConfig()) ?? [];
	}

	function buildOptions(sourceFields: CustomTableField[], pathPrefix = '', depth = 0): FieldOption[] {
		if (depth > 16) return [];

		const result: FieldOption[] = [];
		for (const field of sourceFields) {
			const identifier = mode === 'uuid' ? field.uuid : field.normalized_name;
			const fieldPath = pathPrefix ? `${pathPrefix}.${identifier}` : identifier;

			if (field.field_type === 'relation') {
				// Une relation simple peut être parcourue directement, sans créer de répétition.
				result.push(...buildOptions(getChildFields(field), fieldPath, depth + 1));
				continue;
			}

			if (field.field_type === 'relation_multiple') continue;
			result.push({ value: fieldPath, label: fieldPath });
		}
		return result;
	}

	function getRelationScope(key: string) {
		const relationField = fields.find(
			(field) => (mode === 'uuid' ? field.uuid : field.normalized_name) === key && (field.field_type === 'relation' || field.field_type === 'relation_multiple')
		);
		if (!relationField) return null;
		return {
			fields: getChildFields(relationField),
			prefix: prefix ? `${prefix}.${mode === 'uuid' ? relationField.uuid : relationField.normalized_name}` : (mode === 'uuid' ? relationField.uuid : relationField.normalized_name)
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
		if (key !== undefined) next[key] = nextValue;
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
			<Select.Root type="single" value={typeof value === 'string' ? value : undefined} items={options}
				onValueChange={(next) => onChange(next || null)}>
				<Select.Trigger class="h-9 w-full text-xs"><Select.Value placeholder="Sélectionner un champ…" /></Select.Trigger>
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
{:else if isArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				<ListTree class="size-4 shrink-0 text-muted-foreground" />
				<span class="text-xs font-medium">Tableau</span>
				<span class="text-[11px] text-muted-foreground">Relation multiple</span>
			</button>
			<div class="w-full sm:w-64">
				<Select.Root type="single" value={selectedRelationName ?? undefined} items={relationOptions}
					onValueChange={(next) => onRelationBindingChange(path, next || null)}>
					<Select.Trigger class="h-9 w-full bg-background text-xs"><Select.Value placeholder="Sélectionner une relation…" /></Select.Trigger>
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
					<RecordProjectionMapperNode value={(value as unknown[])[0] ?? {}} fields={selectedRelationFields} mode={mode}
						prefix={prefix ? `${prefix}.${mode === 'uuid' ? selectedRelation.uuid : selectedRelation.normalized_name}` : (mode === 'uuid' ? selectedRelation.uuid : selectedRelation.normalized_name)}
						inheritedOptions={options}
						path={`${path}[]`} relationBindings={relationBindings}
						onRelationBindingChange={onRelationBindingChange} depth={depth + 1}
						onChange={(next) => {
							const items = [...(value as unknown[])];
						if (items.length === 0) items.push(next);
						else items[0] = next;
						onChange(items);
						}} />
				</div>
			{/if}
		{/if}
	</div>
{:else if isObject}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				<Braces class="size-4 shrink-0 text-muted-foreground" />
				<span class="text-xs font-medium">Objet</span>
				<span class="text-[11px] text-muted-foreground">{entries.length} propriété{entries.length > 1 ? 's' : ''}</span>
			</button>
		</div>
		{#if expanded}
			<div class="space-y-2 border-s-2 border-dashed ps-3">
				{#each entries as [key, child], index (key)}
					{@const childIsArray = Array.isArray(child)}
					{@const childIsObject = typeof child === 'object' && child !== null && !childIsArray}
					{@const childScope = childIsObject ? getRelationScope(key) : null}
					<div class="space-y-1">
						<p class="px-1 text-xs font-semibold text-foreground">{key}</p>
						{#if childIsObject && !childScope}
							<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
								Impossible de déterminer la relation source pour « {key} ». Associez les objets imbriqués à une relation de la table courante.
							</div>
						{:else}
							<RecordProjectionMapperNode value={child} fields={childScope?.fields ?? fields} mode={mode}
								prefix={childScope?.prefix ?? prefix} path={`${path}.${key}`}
								relationBindings={relationBindings} onRelationBindingChange={onRelationBindingChange}
								depth={depth + 1} onChange={(next) => updateEntry(index, next)} />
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
		mode?: 'uuid' | 'normalized_name';
		prefix?: string;
		path?: string;
		relationBindings: Record<string, string>;
		onRelationBindingChange: (path: string, relation: string | null) => void;
		depth?: number;
		onChange: (value: unknown) => void;
	} = $props();

	const isArray = $derived(Array.isArray(value));
	const isObject = $derived(typeof value === 'object' && value !== null && !Array.isArray(value));
	function collectMappedPaths(node: unknown): string[] {
		if (typeof node === 'string') return [node];
		if (Array.isArray(node)) return node.flatMap(collectMappedPaths);
		if (typeof node === 'object' && node !== null) {
			return Object.values(node as Record<string, unknown>).flatMap(collectMappedPaths);
		}
		return [];
	}

	function inferSelectedRelationName(): string | null {
		if (!Array.isArray(value)) return null;

		const mappedPaths = collectMappedPaths(value);
		const scopePrefix = prefix ? `${prefix}.` : '';

		const inferred = fields.find((field) => {
			if (field.field_type !== 'relation_multiple') return false;
			const identifier = mode === 'uuid' ? field.uuid : field.normalized_name;
			const relationPath = `${scopePrefix}${identifier}`;
			return mappedPaths.some((mappedPath) =>
				mappedPath === relationPath || mappedPath.startsWith(`${relationPath}.`)
			);
		});

		return inferred ? (mode === 'uuid' ? inferred.uuid : inferred.normalized_name) : null;
	}

	const selectedRelationName = $derived(
		relationBindings[path] ?? inferSelectedRelationName()
	);
	const selectedRelation = $derived(
		selectedRelationName
			? fields.find((field) => (mode === 'uuid' ? field.uuid : field.normalized_name) === selectedRelationName && field.field_type === 'relation_multiple')
			: undefined
	);
	const selectedRelationFields = $derived(getChildFields(selectedRelation));
	const relationOptions = $derived(
		fields.filter((field) => field.field_type === 'relation_multiple')
			.map((field) => ({ value: mode === 'uuid' ? field.uuid : field.normalized_name, label: field.name }))
	);
	const entries = $derived(
		isArray
			? (value as unknown[]).map((item, index) => [String(index), item] as const)
			: isObject ? Object.entries(value as Record<string, unknown>) : []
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
				const identifier = mode === 'uuid' ? field.uuid : field.normalized_name;
				const fieldPath = pathPrefix ? `${pathPrefix}.${identifier}` : identifier;
				return { value: fieldPath, label: fieldPath };
			});
	}

	function getRelationScope(key: string) {
		const relationField = fields.find(
			(field) => (mode === 'uuid' ? field.uuid : field.normalized_name) === key && (field.field_type === 'relation' || field.field_type === 'relation_multiple')
		);
		if (!relationField) return null;
		return {
			fields: getChildFields(relationField),
			prefix: prefix ? `${prefix}.${mode === 'uuid' ? relationField.uuid : relationField.normalized_name}` : (mode === 'uuid' ? relationField.uuid : relationField.normalized_name)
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
		if (key !== undefined) next[key] = nextValue;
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
			<Select.Root type="single" value={typeof value === 'string' ? value : undefined} items={options}
				onValueChange={(next) => onChange(next || null)}>
				<Select.Trigger class="h-9 w-full text-xs"><Select.Value placeholder="Sélectionner un champ…" /></Select.Trigger>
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
{:else if isArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				<ListTree class="size-4 shrink-0 text-muted-foreground" />
				<span class="text-xs font-medium">Tableau</span>
				<span class="text-[11px] text-muted-foreground">Relation multiple</span>
			</button>
			<div class="w-full sm:w-64">
				<Select.Root type="single" value={selectedRelationName ?? undefined} items={relationOptions}
					onValueChange={(next) => onRelationBindingChange(path, next || null)}>
					<Select.Trigger class="h-9 w-full bg-background text-xs"><Select.Value placeholder="Sélectionner une relation…" /></Select.Trigger>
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
					<RecordProjectionMapperNode value={(value as unknown[])[0] ?? {}} fields={selectedRelationFields} mode={mode}
						prefix={prefix ? `${prefix}.${mode === 'uuid' ? selectedRelation.uuid : selectedRelation.normalized_name}` : (mode === 'uuid' ? selectedRelation.uuid : selectedRelation.normalized_name)}
						path={`${path}[]`} relationBindings={relationBindings}
						onRelationBindingChange={onRelationBindingChange} depth={depth + 1}
						onChange={(next) => {
							const items = [...(value as unknown[])];
						if (items.length === 0) items.push(next);
						else items[0] = next;
						onChange(items);
						}} />
				</div>
			{/if}
		{/if}
	</div>
{:else if isObject}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				<Braces class="size-4 shrink-0 text-muted-foreground" />
				<span class="text-xs font-medium">Objet</span>
				<span class="text-[11px] text-muted-foreground">{entries.length} propriété{entries.length > 1 ? 's' : ''}</span>
			</button>
		</div>
		{#if expanded}
			<div class="space-y-2 border-s-2 border-dashed ps-3">
				{#each entries as [key, child], index (key)}
					{@const childIsArray = Array.isArray(child)}
					{@const childIsObject = typeof child === 'object' && child !== null && !childIsArray}
					{@const childScope = childIsObject ? getRelationScope(key) : null}
					<div class="space-y-1">
						<p class="px-1 text-xs font-semibold text-foreground">{key}</p>
						{#if childIsObject && !childScope}
							<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
								Impossible de déterminer la relation source pour « {key} ». Associez les objets imbriqués à une relation de la table courante.
							</div>
						{:else}
							<RecordProjectionMapperNode value={child} fields={childScope?.fields ?? fields} mode={mode}
								prefix={childScope?.prefix ?? prefix} path={`${path}.${key}`}
								relationBindings={relationBindings} onRelationBindingChange={onRelationBindingChange}
								depth={depth + 1} onChange={(next) => updateEntry(index, next)} />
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
