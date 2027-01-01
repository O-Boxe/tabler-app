<script lang="ts">
	import { Braces, ChevronDown, ChevronRight, ListTree } from '@lucide/svelte';
	import RecordProjectionMapperNode from './record-projection-mapper-node.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { Input } from '#lib/components/ui/input/index.js';
	import RecordProjectionConstantMenu from './record-projection-constant-menu.svelte';
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
	import { constants } from '#lib/registry/constants/constant-registry';
	import { customTables } from '../custom-tables-registry';
	import { customTableFields } from '#lib/registry/custom-table-fields/custom-table-fields-registry.ts';

	type FieldScope = { fields: CustomTableField[]; prefix: string; depth: number };
	const MAX_RELATION_DEPTH = 7;

	let {
		value,
		fields,
		mode = 'normalized_name',
		allowConstants = false,
		prefix = '',
		inheritedScopes = [],
		path = '',
		relationBindings,
		onRelationBindingChange,
		depth = 0,
		relationDepth = 0,
		onChange
	}: {
		value: unknown;
		fields: CustomTableField[];
		mode?: 'uuid' | 'normalized_name';
		allowConstants?: boolean;
		prefix?: string;
		inheritedScopes?: FieldScope[];
		path?: string;
		relationBindings: Record<string, string>;
		onRelationBindingChange: (path: string, relation: string | null) => void;
		depth?: number;
		relationDepth?: number;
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

	function getChildFields(field?: CustomTableField) {
		if (!field) return [];
		const type = customTableFieldTypes.get(field.field_type);
		return type?.getChildFields?.(field.props ?? type.defaultConfig()) ?? [];
	}

	function identifierOf(field: CustomTableField) {
		return mode === 'uuid' ? field.uuid : field.normalized_name;
	}

	function inferSelectedRelationName(): string | null {
		if (!Array.isArray(value)) return null;
		const mappedPaths = collectMappedPaths(value);
		const scopePrefix = prefix ? `${prefix}.` : '';
		const inferred = fields.find((field) => {
			if (field.field_type !== 'relation_multiple') return false;
			const relationPath = `${scopePrefix}${identifierOf(field)}`;
			return mappedPaths.some((mappedPath) =>
				mappedPath === relationPath || mappedPath.startsWith(`${relationPath}.`)
			);
		});
		return inferred ? identifierOf(inferred) : null;
	}

	const selectedRelationName = $derived(relationBindings[path] ?? inferSelectedRelationName());
	const selectedRelation = $derived(
		selectedRelationName
			? fields.find((field) => identifierOf(field) === selectedRelationName && field.field_type === 'relation_multiple')
			: undefined
	);
	const selectedRelationFields = $derived(getChildFields(selectedRelation));
	const relationOptions = $derived(
		fields.filter((field) => field.field_type === 'relation_multiple')
			.map((field) => ({ value: identifierOf(field), label: field.name }))
	);
	const entries = $derived(
		isArray
			? (value as unknown[]).map((item, index) => [String(index), item] as const)
			: isObject ? Object.entries(value as Record<string, unknown>) : []
	);
	const options = $derived(inheritedScopes);
	function resolveLabel(binding: string): string {
		// Les constantes utilisent le préfixe bind: et ne sont pas résolues comme des champs.
		if (binding.startsWith('bind:')) return resolveBindingLabel(binding);

		const identifier = binding.split('.').filter(Boolean).at(-1);
		if (!identifier) return binding;

		return customTableFields.get(identifier)?.name ?? binding;
	}

	const constantItems = constants.selectAll();
	const customTablesList = customTables.selectAll();
    
    function resolveBindingLabel(binding: string): string {
		if (!binding.startsWith('bind:')) return binding;

		const identifier = binding.slice('bind:'.length).split('.').filter(Boolean).at(-1);
		if (!identifier) return binding;

		const constant = $constantItems.find(
			(item) => item.uuid === identifier || item.normalized_name === identifier
		);
		if (constant) return constant.name;

		const knownFields: CustomTableField[] = [
			...fields,
			...inheritedScopes.flatMap((scope) => scope.fields),
			...$customTablesList.flatMap((table) => table.custom_fields ?? [])
		];
		const visited = new Set<string>();
		for (let index = 0; index < knownFields.length; index += 1) {
			const field = knownFields[index];
			if (!field || visited.has(field.uuid)) continue;
			visited.add(field.uuid);
			if (field.uuid === identifier || field.normalized_name === identifier) return field.name;
			knownFields.push(...getChildFields(field));
		}
		return binding;
	}

	const rawBinding = $derived(typeof value === 'string' && !value.startsWith('bind:') ? value.split('>', 1)[0] : '');
	const transformationExpression = $derived(typeof value === 'string' && value.includes('>') ? value.slice(value.indexOf('>') + 1) : '');
	const transformationName = $derived(transformationExpression.split(':', 1)[0] ?? '');
	const transformationArgs = $derived(transformationExpression.includes(':') ? transformationExpression.slice(transformationExpression.indexOf(':') + 1) : '');
	const boundField = $derived.by(() => {
		if (!rawBinding) return undefined;
		const candidates = [
			...fields.map((field) => ({ field, scopePrefix: prefix })),
			...inheritedScopes.flatMap((scope) => scope.fields.map((field) => ({ field, scopePrefix: scope.prefix })))
		];
		return candidates.find(({ field, scopePrefix }) => fieldPath(field, scopePrefix) === rawBinding)?.field;
	});
	const transformationOptions = $derived(boundField?.transformations ?? []);
	const triggerLabel = $derived(typeof value === 'string' ? resolveLabel(rawBinding || value) : 'Sélectionner un champ…');

	function updateTransformation(name: string, args?: string) {
		if (!rawBinding) return;
		if (!name) { onChange(rawBinding); return; }
		const definition = transformationOptions.find((option) => option.name === name);
		const initialArgs = args ?? (definition?.arguments ?? []).map((argument) => argument.options?.[0]?.value ?? '').join('|');
		onChange(`${rawBinding}>${name}:${initialArgs}`);
	}
	function updateTransformationArgument(index: number, nextValue: string) {
		const definition = transformationOptions.find((option) => option.name === transformationName);
		if (!definition) return;
		const args = transformationArgs ? transformationArgs.split('|') : [];
		args[index] = nextValue;
		while (args.length < definition.arguments.length) args.push('');
		updateTransformation(transformationName, args.slice(0, definition.arguments.length).join('|'));
	}

	let expanded = $state(true);

	function fieldPath(field: CustomTableField, pathPrefix: string) {
		const identifier = identifierOf(field);
		return pathPrefix ? `${pathPrefix}.${identifier}` : identifier;
	}

	function getRelationScope(key: string, sourceFields: CustomTableField[], pathPrefix: string, currentMode: 'uuid' | 'normalized_name') {
		const relationField = sourceFields.find(
			(field) => (currentMode === 'uuid' ? field.uuid : field.normalized_name) === key &&
				(field.field_type === 'relation' || field.field_type === 'relation_multiple')
		);
		if (!relationField) return null;
		return {
			field: relationField,
			fields: getChildFields(relationField),
			prefix: pathPrefix ? `${pathPrefix}.${currentMode === 'uuid' ? relationField.uuid : relationField.normalized_name}` : (currentMode === 'uuid' ? relationField.uuid : relationField.normalized_name)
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

{#snippet relationFieldItems(sourceFields: CustomTableField[], pathPrefix: string, currentDepth: number)}
	{#each sourceFields as field (field.uuid)}
		{@const currentPath = fieldPath(field, pathPrefix)}
		{#if field.field_type === 'relation' && currentDepth < MAX_RELATION_DEPTH}
			<DropdownMenu.Sub>
				<DropdownMenu.SubTrigger>{field.name}</DropdownMenu.SubTrigger>
				<DropdownMenu.SubContent>
					{@render relationFieldItems(getChildFields(field), currentPath, currentDepth + 1)}
				</DropdownMenu.SubContent>
			</DropdownMenu.Sub>
		{:else if field.field_type !== 'relation' && field.field_type !== 'relation_multiple'}
			<DropdownMenu.Item onSelect={() => onChange(currentPath)}>{field.name}</DropdownMenu.Item>
		{/if}
	{/each}
{/snippet}

{#if value === null || typeof value === 'string'}
	<div class="flex min-w-0 flex-wrap items-center gap-3 rounded-lg border bg-background px-3 py-2">
		<div class="min-w-0 flex-1">
			<p class="truncate text-xs font-medium">{typeof value === 'string' ? triggerLabel : 'Champ à associer'}</p>
			<p class="text-[11px] text-muted-foreground">{typeof value === 'string' ? 'Association actuelle' : 'Aucune association'}</p>
		</div>
		<div class="w-full min-w-48 sm:w-64">
			<DropdownMenu.Root>
				<DropdownMenu.Trigger class="flex h-9 w-full items-center justify-between rounded-md border bg-background px-3 text-xs hover:bg-accent">
					<span class="truncate">{triggerLabel}</span>
					<ChevronDown class="ms-2 size-3.5 shrink-0 text-muted-foreground" />
				</DropdownMenu.Trigger>
				<DropdownMenu.Content class="max-h-80 min-w-56 overflow-y-auto">
					{#if allowConstants}
						<RecordProjectionConstantMenu {mode} onSelect={onChange} />
						<DropdownMenu.Separator />
					{/if}
					{#if options.length > 0}
						<DropdownMenu.Group>
							<DropdownMenu.GroupHeading>Champs du contexte courant</DropdownMenu.GroupHeading>
							{@render relationFieldItems(fields, prefix, relationDepth)}
						</DropdownMenu.Group>
						<DropdownMenu.Separator />
						<DropdownMenu.Group>
							<DropdownMenu.GroupHeading>Champs des contextes parents</DropdownMenu.GroupHeading>
							{#each options as scope, scopeIndex (scopeIndex)}
								{@render relationFieldItems(scope.fields, scope.prefix, scope.depth)}
							{/each}
						</DropdownMenu.Group>
					{:else}
						{@render relationFieldItems(fields, prefix, relationDepth)}
					{/if}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>
	</div>
	{#if typeof value === 'string' && boundField && transformationOptions.length > 0}
		<div class="ms-3 grid gap-2 rounded-lg border border-dashed bg-muted/20 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
			<div class="space-y-1">
				<label class="text-[11px] font-medium text-muted-foreground">Transformation</label>
				<select class="h-8 w-full rounded-md border bg-background px-2 text-xs" value={transformationName} onchange={(event) => updateTransformation(event.currentTarget.value)}>
					<option value="">Aucune transformation</option>
					{#each transformationOptions as option (option.name)}
						<option value={option.name}>{option.label}</option>
					{/each}
				</select>
			</div>
			{#if transformationName}
				{@const definition = transformationOptions.find((option) => option.name === transformationName)}
				{#each definition?.arguments ?? [] as argument, index (argument.name)}
					<div class="space-y-1">
						<label class="text-[11px] font-medium text-muted-foreground">{argument.label}</label>
						{#if argument.options && argument.options.length > 0}
							<select class="h-8 w-full rounded-md border bg-background px-2 text-xs" value={transformationArgs.split('|')[index] ?? ''} onchange={(event) => updateTransformationArgument(index, event.currentTarget.value)}>
								{#each argument.options as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
							</select>
						{:else}
							<Input value={transformationArgs.split('|')[index] ?? ''} class="h-8 text-xs" oninput={(event) => updateTransformationArgument(index, event.currentTarget.value)} />
						{/if}
					</div>
				{/each}
				<p class="sm:col-span-2 text-[11px] text-muted-foreground">{definition?.description}</p>
			{/if}
		</div>
	{/if}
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
					<RecordProjectionMapperNode value={(value as unknown[])[0] ?? {}} fields={selectedRelationFields} mode={mode} {allowConstants}
						prefix={fieldPath(selectedRelation, prefix)} inheritedScopes={[...inheritedScopes, { fields, prefix, depth: relationDepth }]}
						path={`${path}[]`} relationBindings={relationBindings}
						onRelationBindingChange={onRelationBindingChange} depth={depth + 1} relationDepth={relationDepth}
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
					{@const childScope = childIsObject ? getRelationScope(key, fields, prefix, mode) : null}
					<div class="space-y-1">
						<p class="px-1 text-xs font-semibold text-foreground">{key}</p>
						{#if childIsObject && !childScope}
							<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
								Impossible de déterminer la relation source pour « {key} ». Associez les objets imbriqués à une relation de la table courante.
							</div>
						{:else}
							<RecordProjectionMapperNode value={child} fields={childScope?.fields ?? fields} mode={mode} {allowConstants}
								prefix={childScope?.prefix ?? prefix} inheritedScopes={childScope ? [...inheritedScopes, { fields, prefix, depth: relationDepth }] : inheritedScopes} path={`${path}.${key}`}
								relationBindings={relationBindings} onRelationBindingChange={onRelationBindingChange}
								depth={depth + 1} relationDepth={childScope ? relationDepth + (childScope.field.field_type === 'relation' ? 1 : 0) : relationDepth}
								onChange={(next) => updateEntry(index, next)} />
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

