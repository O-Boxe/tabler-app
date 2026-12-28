<script lang="ts">
	import { Braces, Code2, Plus, RotateCcw } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { customTables } from '../custom-tables-registry';
	import RecordProjectionField from './record-projection-field.svelte';
	import {
		createProjectionId,
		parseProjection,
		serializeProjection,
		type ProjectionNode
	} from './record-projection-types';

	let {
		tableUuid,
		mode = 'normalized_name',
		value = null,
		onChange
	}: {
		tableUuid: string;
		mode?: 'uuid' | 'normalized_name';
		value?: Record<string, unknown> | null;
		onChange?: (configuration: Record<string, unknown>) => void;
	} = $props();

	const tables = customTables.selectAll();
	const table = $derived($tables.find((item) => item.uuid === tableUuid));
	const fields = $derived(table?.custom_fields ?? []);

	let nodes = $state<ProjectionNode[]>([]);
	let showJson = $state(false);
	let lastInputSignature = '';

	function signature(input: unknown) {
		return `${tableUuid}:${mode}:${JSON.stringify(input ?? {})}:${fields.map((field) => field.uuid).join(',')}`;
	}

	$effect(() => {
		const nextSignature = signature(value);
		if (nextSignature === lastInputSignature) return;
		nodes = parseProjection(value, fields, mode);
		lastInputSignature = nextSignature;
	});

	const configuration = $derived(serializeProjection(nodes, fields, mode));
	const configurationJson = $derived(JSON.stringify(configuration, null, 2));

	function emit(nextNodes: ProjectionNode[]) {
		nodes = nextNodes;
		const next = serializeProjection(nextNodes, fields, mode);
		lastInputSignature = signature(next);
		onChange?.(next);
	}

	function addField(field: CustomTableField) {
		const node: ProjectionNode = {
			id: createProjectionId(),
			fieldUuid: field.uuid,
			outputName: field.normalized_name,
			forceArray: false,
			children: []
		};
		emit([...nodes, node]);
	}

	function updateNode(index: number, node: ProjectionNode) {
		const next = [...nodes];
		next[index] = node;
		emit(next);
	}

	function removeNode(index: number) {
		emit(nodes.filter((_, i) => i !== index));
	}

	function reset() {
		emit([]);
	}
</script>

<div class="min-w-0 space-y-4">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="flex items-start gap-3">
			<div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
				<Braces class="size-4" />
			</div>
			<div>
				<h3 class="text-sm font-semibold">Structure de sortie</h3>
				<p class="mt-0.5 max-w-xl text-xs text-muted-foreground">
					Sélectionnez les champs à retourner, renommez-les et développez les relations pour choisir leurs sous-champs.
				</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			<Button variant="ghost" size="sm" class="h-8 gap-1.5 text-xs" onclick={() => (showJson = !showJson)}>
				<Code2 class="size-3.5" />
				{showJson ? 'Masquer JSON' : 'Voir JSON'}
			</Button>
			<Button variant="ghost" size="sm" class="h-8 gap-1.5 text-xs" onclick={reset} disabled={nodes.length === 0}>
				<RotateCcw class="size-3.5" />
				Réinitialiser
			</Button>
		</div>
	</div>

	{#if !table}
		<div class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
			Table introuvable. Vérifiez le tableUuid transmis au composant.
		</div>
	{:else}
		<div class="space-y-3">
			<div class="flex items-center justify-between gap-2">
				<div>
					<p class="text-xs font-medium">{table.plural_name}</p>
					<p class="text-[11px] text-muted-foreground">{nodes.length} champ{nodes.length > 1 ? 's' : ''} sélectionné{nodes.length > 1 ? 's' : ''}</p>
				</div>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button {...props} size="sm" class="h-8 gap-1.5 text-xs">
								<Plus class="size-3.5" />
								Ajouter un champ
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="max-h-80 overflow-y-auto">
						{#each fields as field (field.uuid)}
							<DropdownMenu.Item onSelect={() => addField(field)}>
								<span class="truncate">{field.name}</span>
								<span class="ms-2 text-[11px] text-muted-foreground">{field.field_type}</span>
							</DropdownMenu.Item>
						{:else}
							<p class="px-2 py-1.5 text-xs text-muted-foreground">Aucun champ dans cette table.</p>
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>

			{#if nodes.length === 0}
				<div class="rounded-xl border border-dashed bg-muted/20 px-4 py-10 text-center">
					<div class="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-muted">
						<Plus class="size-5 text-muted-foreground" />
					</div>
					<p class="text-sm font-medium">Aucun champ sélectionné</p>
					<p class="mt-1 text-xs text-muted-foreground">Commencez par ajouter les champs qui composeront votre résultat.</p>
				</div>
			{:else}
				<div class="space-y-2">
					{#each nodes as node, index (node.id)}
						<RecordProjectionField
							{node}
							{fields}
							{mode}
							onChange={(updated) => updateNode(index, updated)}
							onRemove={() => removeNode(index)}
						/>
					{/each}
				</div>
			{/if}
		</div>

		{#if showJson}
			<div class="overflow-hidden rounded-lg border">
				<div class="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
					<Code2 class="size-3.5 text-muted-foreground" />
					<span class="text-xs font-medium">Configuration JSON</span>
				</div>
				<pre class="max-h-80 overflow-auto bg-muted/20 p-3 text-xs leading-relaxed"><code>{configurationJson}</code></pre>
			</div>
		{/if}
	{/if}
</div>
