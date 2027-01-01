<script lang="ts">
	import { ChevronDown, ChevronRight, Layers2, ListTree, Trash2 } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import {
		createProjectionId,
		getProjectionChildFields,
		isProjectionRelation,
		type ProjectionNode
	} from './record-projection-types';
	import RecordProjectionField from './record-projection-field.svelte';

	let {
		node,
		fields,
		mode = 'normalized_name',
		depth = 0,
		onChange,
		onRemove
	}: {
		node: ProjectionNode;
		fields: CustomTableField[];
		mode?: 'uuid' | 'normalized_name';
		depth?: number;
		onChange: (node: ProjectionNode) => void;
		onRemove: () => void;
	} = $props();

	const field = $derived(fields.find((item) => item.uuid === node.fieldUuid));
	const relation = $derived(field ? isProjectionRelation(field) : false);
	const childFields = $derived(field ? getProjectionChildFields(field) : []);
	let expanded = $state(true);
	const transformationOptions = $derived(field?.transformations ?? []);
	const transformationName = $derived(node.transformation?.split(':', 1)[0] ?? '');
	const transformationArgs = $derived(node.transformation?.includes(':') ? node.transformation.slice(node.transformation.indexOf(':') + 1) : '');

	function setTransformation(name: string) {
		if (!name) { update({ transformation: undefined }); return; }
		const existing = node.transformation?.startsWith(`${name}:`) ? node.transformation : `${name}:`;
		update({ transformation: existing });
	}

	function setTransformationArgs(args: string) {
		if (transformationName) update({ transformation: `${transformationName}:${args}` });
	}
	const transformationOptions = $derived(field?.transformations ?? []);
	const transformationName = $derived(node.transformation?.split(':', 1)[0] ?? '');
	const transformationArgs = $derived(node.transformation?.includes(':') ? node.transformation.slice(node.transformation.indexOf(':') + 1) : '');

	function setTransformation(name: string) {
		if (!name) { update({ transformation: undefined }); return; }
		const existing = node.transformation?.startsWith(`${name}:`) ? node.transformation : `${name}:`;
		update({ transformation: existing });
	}

	function setTransformationArgs(args: string) {
		if (transformationName) update({ transformation: `${transformationName}:${args}` });
	}

	function update(patch: Partial<ProjectionNode>) {
		onChange({ ...node, ...patch });
	}

	function addField(selected: CustomTableField) {
		const child: ProjectionNode = {
			id: createProjectionId(),
			fieldUuid: selected.uuid,
			outputName: selected.normalized_name,
			forceArray: false,
			children: []
		};
		update({ children: [...node.children, child] });
	}

	function updateChild(index: number, child: ProjectionNode) {
		const children = [...node.children];
		children[index] = child;
		update({ children });
	}

	function removeChild(index: number) {
		update({ children: node.children.filter((_, i) => i !== index) });
	}
</script>

<div class="min-w-0 space-y-2">
	<div class="flex min-w-0 items-center gap-2 rounded-lg border bg-card p-2">
		<div class="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
			{#if relation}<Layers2 class="size-4" />{:else}<ListTree class="size-4" />{/if}
		</div>

		<div class="min-w-0 flex-1">
			<div class="truncate text-xs font-medium">{field?.name ?? 'Champ indisponible'}</div>
			<div class="text-[11px] text-muted-foreground">{field?.normalized_name}</div>
		</div>

		<div class="w-32 shrink-0">
			<Input
				value={node.outputName}
				placeholder="Nom de sortie"
				class="h-8 text-xs"
				oninput={(event) => update({ outputName: event.currentTarget.value })}
			/>
		</div>

		{#if relation}
			{#if field?.field_type === 'relation'}
				<Button
					variant="outline"
					size="sm"
					class="h-8 gap-1.5 px-2 text-xs"
					onclick={() => update({ forceArray: !node.forceArray })}
					aria-pressed={node.forceArray}
					title="Forcer le résultat sous forme de tableau"
				>
					<ListTree class="size-3.5" />
					{node.forceArray ? 'Tableau' : 'Objet'}
				</Button>
			{:else}
				<span class="rounded-md bg-muted px-2 py-1.5 text-[11px] text-muted-foreground">Tableau automatique</span>
			{/if}
			<Button
				variant="ghost"
				size="icon-sm"
				class="size-8"
				aria-label={expanded ? 'Réduire la relation' : 'Développer la relation'}
				onclick={() => (expanded = !expanded)}
			>
				{#if expanded}<ChevronDown class="size-4" />{:else}<ChevronRight class="size-4" />{/if}
			</Button>
		{/if}

		<Button variant="ghost" size="icon-sm" class="size-8 text-muted-foreground" aria-label="Supprimer le champ" onclick={onRemove}>
			<Trash2 class="size-4" />
		</Button>
	</div>

	{#if !relation && transformationOptions.length > 0}
		<div class="ms-10 grid gap-2 rounded-lg border border-dashed bg-muted/20 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
			<div class="space-y-1">
				<label class="text-[11px] font-medium text-muted-foreground">Transformation</label>
				<select class="h-8 w-full rounded-md border bg-background px-2 text-xs" value={transformationName} onchange={(event) => setTransformation(event.currentTarget.value)}>
					<option value="">Aucune transformation</option>
					{#each transformationOptions as option (option.name)}<option value={option.name}>{option.label}</option>{/each}
				</select>
			</div>
			{#if transformationName}
				<div class="space-y-1">
					<label class="text-[11px] font-medium text-muted-foreground">Paramètres (séparés par |)</label>
					<Input value={transformationArgs} class="h-8 text-xs" placeholder={transformationName === 'date-format' ? 'dd/mm/yyyy' : transformationName === 'bool-to-text' ? '"Payé"|"Non payé"' : '2'} oninput={(event) => setTransformationArgs(event.currentTarget.value)} />
				</div>
				<p class="sm:col-span-2 text-[11px] text-muted-foreground">{transformationOptions.find((option) => option.name === transformationName)?.description}</p>
			{/if}
		</div>
	{/if}

	{#if relation && expanded}
		<div class="ms-4 space-y-2 border-s-2 border-dashed border-border ps-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<p class="text-xs font-medium">Champs de {field?.name}</p>
					<p class="text-[11px] text-muted-foreground">
						{node.forceArray ? 'La relation sera toujours renvoyée dans un tableau.' : field?.field_type === 'relation_multiple' ? 'Les enregistrements liés seront renvoyés dans un tableau.' : 'La relation sera renvoyée comme objet.'}
					</p>
				</div>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline" size="sm" class="h-8 gap-1.5 text-xs">
								<span class="text-base leading-none">+</span>
								Ajouter un champ
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="max-h-72 overflow-y-auto">
						{#each childFields.filter((item) => !isProjectionRelation(item) || depth < 16) as childField (childField.uuid)}
							<DropdownMenu.Item onSelect={() => addField(childField)}>
								<span class="truncate">{childField.name}</span>
								<span class="ms-2 text-[11px] text-muted-foreground">{childField.field_type}</span>
							</DropdownMenu.Item>
						{:else}
							<p class="px-2 py-1.5 text-xs text-muted-foreground">Aucun champ disponible.</p>
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>

			{#if node.children.length === 0}
				<div class="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
					Ajoutez les champs à inclure dans cette relation.
				</div>
			{:else}
				<div class="space-y-2">
					{#each node.children as child, index (child.id)}
						<RecordProjectionField
							node={child}
							fields={childFields}
							{mode}
							depth={depth + 1}
							onChange={(updated) => updateChild(index, updated)}
							onRemove={() => removeChild(index)}
						/>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
