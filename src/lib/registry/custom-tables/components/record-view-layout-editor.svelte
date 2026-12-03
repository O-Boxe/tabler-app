<script lang="ts">
	import { ArrowDown, ArrowUp, ChevronDown, Plus, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { getSelectFieldOptions, type ViewLayoutComponent } from './record-view-types';
	import RecordViewLayoutEditor from './record-view-layout-editor.svelte';

	let {
		fields,
		layout,
		onChange,
		fixedItems = false
	}: {
		fields: CustomTableField[];
		layout: ViewLayoutComponent[];
		onChange: (layout: ViewLayoutComponent[]) => void;
		fixedItems?: boolean;
	} = $props();

	const selectFields = $derived(fields.filter((field) => field.field_type === 'select'));
	const firstFieldUuid = $derived(fields[0]?.uuid);

	function fieldLabel(fieldUuid: string) {
		return fields.find((field) => field.uuid === fieldUuid)?.name ?? 'Champ supprimé';
	}

	function componentLabel(component: ViewLayoutComponent) {
		if (component.type === 'field_value') return `Champ · ${fieldLabel(component.field_uuid)}`;
		if (component.type === 'select_steps') return `Étapes · ${fieldLabel(component.field_uuid)}`;
		return component.type === 'block_2' ? 'Bloc · 2 colonnes' : 'Bloc · 3 colonnes';
	}

	function createFieldValue(fieldUuid: string): ViewLayoutComponent {
		return { type: 'field_value', field_uuid: fieldUuid };
	}

	function createSelectSteps(field: CustomTableField): ViewLayoutComponent {
		return {
			type: 'select_steps',
			field_uuid: field.uuid,
			order: getSelectFieldOptions(field).map((option) => option.value)
		};
	}

	function createBlock(type: 'block_2' | 'block_3'): ViewLayoutComponent | null {
		if (!firstFieldUuid) return null;
		const count = type === 'block_2' ? 2 : 3;
		return {
			type,
			children: Array.from({ length: count }, () => createFieldValue(firstFieldUuid))
		};
	}

	function addField(field: CustomTableField) {
		onChange([...layout, createFieldValue(field.uuid)]);
	}

	function addSteps(field: CustomTableField) {
		onChange([...layout, createSelectSteps(field)]);
	}

	function addBlock(type: 'block_2' | 'block_3') {
		const block = createBlock(type);
		if (block) onChange([...layout, block]);
	}

	function updateComponent(index: number, component: ViewLayoutComponent) {
		onChange(layout.map((current, currentIndex) => (currentIndex === index ? component : current)));
	}

	function replaceComponentType(index: number, type: string) {
		if (type === 'field_value' && firstFieldUuid) {
			updateComponent(index, createFieldValue(firstFieldUuid));
		} else if (type === 'select_steps' && selectFields[0]) {
			updateComponent(index, createSelectSteps(selectFields[0]));
		} else if (type === 'block_2' || type === 'block_3') {
			const block = createBlock(type);
			if (block) updateComponent(index, block);
		}
	}

	function changeField(index: number, fieldUuid: string) {
		const component = layout[index];
		if (!component) return;
		if (component.type === 'select_steps') {
			const field = selectFields.find((candidate) => candidate.uuid === fieldUuid);
			if (field) updateComponent(index, createSelectSteps(field));
		} else if (component.type === 'field_value') {
			updateComponent(index, createFieldValue(fieldUuid));
		}
	}

	function moveComponent(index: number, direction: -1 | 1) {
		const targetIndex = index + direction;
		if (fixedItems || targetIndex < 0 || targetIndex >= layout.length) return;
		const next = [...layout];
		[next[index], next[targetIndex]] = [next[targetIndex], next[index]];
		onChange(next);
	}

	function removeComponent(index: number) {
		if (fixedItems) return;
		onChange(layout.filter((_, currentIndex) => currentIndex !== index));
	}

	function updateSteps(index: number, order: unknown[]) {
		const component = layout[index];
		if (component?.type === 'select_steps') {
			updateComponent(index, { ...component, order });
		}
	}

	function moveStep(componentIndex: number, stepIndex: number, direction: -1 | 1) {
		const component = layout[componentIndex];
		if (component?.type !== 'select_steps') return;
		const targetIndex = stepIndex + direction;
		if (targetIndex < 0 || targetIndex >= component.order.length) return;
		const order = [...component.order];
		[order[stepIndex], order[targetIndex]] = [order[targetIndex], order[stepIndex]];
		updateSteps(componentIndex, order);
	}

	function removeStep(componentIndex: number, stepIndex: number) {
		const component = layout[componentIndex];
		if (component?.type !== 'select_steps') return;
		updateSteps(
			componentIndex,
			component.order.filter((_, currentIndex) => currentIndex !== stepIndex)
		);
	}

	function restoreMissingSteps(componentIndex: number, field: CustomTableField) {
		const component = layout[componentIndex];
		if (component?.type !== 'select_steps') return;
		const missing = getSelectFieldOptions(field)
			.map((option) => option.value)
			.filter(
				(value) =>
					!component.order.some((current) => JSON.stringify(current) === JSON.stringify(value))
			);
		updateSteps(componentIndex, [...component.order, ...missing]);
	}
</script>

{#snippet componentActions(index: number, label: string)}
	{#if !fixedItems}
		<Button
			variant="ghost"
			size="icon-xs"
			disabled={index === 0}
			aria-label={`Déplacer ${label} vers le haut`}
			onclick={() => moveComponent(index, -1)}
		>
			<ArrowUp class="size-3" />
		</Button>
		<Button
			variant="ghost"
			size="icon-xs"
			disabled={index === layout.length - 1}
			aria-label={`Déplacer ${label} vers le bas`}
			onclick={() => moveComponent(index, 1)}
		>
			<ArrowDown class="size-3" />
		</Button>
		<Button
			variant="ghost"
			size="icon-xs"
			class="text-muted-foreground"
			aria-label={`Retirer ${label}`}
			onclick={() => removeComponent(index)}
		>
			<X class="size-3" />
		</Button>
	{/if}
{/snippet}

{#if !fixedItems}
	<div class="flex items-center justify-between gap-2">
		<p class="text-xs text-muted-foreground">Champs et composants affichés dans cette vue.</p>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline" size="xs" class="gap-1">
						<Plus class="size-3" />
						Ajouter
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="max-h-64 overflow-y-auto">
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>Champs</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="max-h-64 overflow-y-auto">
						{#if fields.length === 0}
							<DropdownMenu.Item disabled>Aucun champ disponible</DropdownMenu.Item>
						{:else}
							{#each fields as field (field.uuid)}
								<DropdownMenu.Item onclick={() => addField(field)}>
									{field.name}
								</DropdownMenu.Item>
							{/each}
						{/if}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>Sélection</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="max-h-64 overflow-y-auto">
						{#if selectFields.length === 0}
							<DropdownMenu.Item disabled>Aucun champ de sélection disponible</DropdownMenu.Item>
						{:else}
							{#each selectFields as field (field.uuid)}
								<DropdownMenu.Item onclick={() => addSteps(field)}>
									{field.name}
								</DropdownMenu.Item>
							{/each}
						{/if}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
				<DropdownMenu.Separator />
				<DropdownMenu.Item disabled={!firstFieldUuid} onclick={() => addBlock('block_2')}>
					Bloc 2
				</DropdownMenu.Item>
				<DropdownMenu.Item disabled={!firstFieldUuid} onclick={() => addBlock('block_3')}>
					Bloc 3
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>
{/if}

{#if layout.length === 0}
	<p class="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
		Aucun composant dans cette vue.
	</p>
{:else}
	<div
		class:space-y-2={!fixedItems}
		class="grid gap-2 {fixedItems
			? layout.length === 2
				? 'sm:grid-cols-2'
				: layout.length === 3
					? 'sm:grid-cols-3'
					: ''
			: ''}"
	>
		{#each layout as component, index (`${component.type}-${index}`)}
			<div class="min-w-0 space-y-2 rounded-md border bg-background p-2">
				{#if component.type === 'field_value'}
					<div class="flex min-w-0 items-center gap-1">
						{#if fixedItems}
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<Button {...props} variant="outline" size="xs" class="shrink-0">
											Champ
											<ChevronDown class="size-3" />
										</Button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="start">
									{#if selectFields.length > 0}
										<DropdownMenu.Item onclick={() => replaceComponentType(index, 'select_steps')}>
											Étapes de sélection
										</DropdownMenu.Item>
									{/if}
									<DropdownMenu.Item onclick={() => replaceComponentType(index, 'block_2')}>
										Bloc 2
									</DropdownMenu.Item>
									<DropdownMenu.Item onclick={() => replaceComponentType(index, 'block_3')}>
										Bloc 3
									</DropdownMenu.Item>
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						{/if}
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										{...props}
										variant="outline"
										size="xs"
										class="w-full min-w-0 flex-1 justify-between"
									>
										<span class="min-w-0 truncate">{fieldLabel(component.field_uuid)}</span>
										<ChevronDown class="size-3 shrink-0" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="max-h-64 overflow-y-auto">
								{#each fields as field (field.uuid)}
									<DropdownMenu.Item onclick={() => changeField(index, field.uuid)}>
										{field.name}
									</DropdownMenu.Item>
								{/each}
							</DropdownMenu.Content>
						</DropdownMenu.Root>
						{@render componentActions(index, componentLabel(component))}
					</div>
				{:else if component.type === 'select_steps'}
					{@const field = selectFields.find((candidate) => candidate.uuid === component.field_uuid)}
					<div class="flex min-w-0 items-center gap-1">
						{#if fixedItems}
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<Button {...props} variant="outline" size="xs" class="shrink-0">
											Sélection
											<ChevronDown class="size-3" />
										</Button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="start">
									<DropdownMenu.Item onclick={() => replaceComponentType(index, 'field_value')}>
										Champ
									</DropdownMenu.Item>
									<DropdownMenu.Item onclick={() => replaceComponentType(index, 'block_2')}>
										Bloc 2
									</DropdownMenu.Item>
									<DropdownMenu.Item onclick={() => replaceComponentType(index, 'block_3')}>
										Bloc 3
									</DropdownMenu.Item>
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						{/if}
						{#if field}
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											variant="outline"
											size="xs"
											class="w-full min-w-0 flex-1 justify-between"
										>
											<span class="min-w-0 truncate">{field.name}</span>
											<ChevronDown class="size-3 shrink-0" />
										</Button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="start" class="max-h-64 overflow-y-auto">
									{#each selectFields as selectField (selectField.uuid)}
										<DropdownMenu.Item onclick={() => changeField(index, selectField.uuid)}>
											{selectField.name}
										</DropdownMenu.Item>
									{/each}
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						{/if}
						{@render componentActions(index, componentLabel(component))}
					</div>
					{#if field}
						<div class="space-y-1">
							{#each component.order as value, stepIndex (`${JSON.stringify(value)}-${stepIndex}`)}
								<div class="flex items-center gap-1 rounded border px-2 py-1">
									<span class="min-w-0 flex-1 truncate text-xs">
										{getSelectFieldOptions(field).find(
											(option) => JSON.stringify(option.value) === JSON.stringify(value)
										)?.label ?? String(value)}
									</span>
									<Button
										variant="ghost"
										size="icon-xs"
										disabled={stepIndex === 0}
										aria-label="Déplacer l'étape vers le haut"
										onclick={() => moveStep(index, stepIndex, -1)}
									>
										<ArrowUp class="size-3" />
									</Button>
									<Button
										variant="ghost"
										size="icon-xs"
										disabled={stepIndex === component.order.length - 1}
										aria-label="Déplacer l'étape vers le bas"
										onclick={() => moveStep(index, stepIndex, 1)}
									>
										<ArrowDown class="size-3" />
									</Button>
									<Button
										variant="ghost"
										size="icon-xs"
										aria-label="Retirer cette étape"
										onclick={() => removeStep(index, stepIndex)}
									>
										<X class="size-3" />
									</Button>
								</div>
							{/each}
							<Button
								variant="outline"
								size="xs"
								disabled={component.order.length >= getSelectFieldOptions(field).length}
								onclick={() => restoreMissingSteps(index, field)}
							>
								Ajouter les étapes manquantes
							</Button>
						</div>
					{:else}
						<p class="text-xs text-destructive">Ce composant doit être lié à un champ select.</p>
					{/if}
				{:else}
					<div class="space-y-2">
						<div class="flex items-center gap-1">
							{#if fixedItems}
								<DropdownMenu.Root>
									<DropdownMenu.Trigger>
										{#snippet child({ props })}
											<Button {...props} variant="outline" size="xs">
												{component.type === 'block_2' ? 'Bloc 2' : 'Bloc 3'}
												<ChevronDown class="size-3" />
											</Button>
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="start">
										<DropdownMenu.Item onclick={() => replaceComponentType(index, 'field_value')}>
											Champ
										</DropdownMenu.Item>
										{#if selectFields.length > 0}
											<DropdownMenu.Item
												onclick={() => replaceComponentType(index, 'select_steps')}
											>
												Sélection
											</DropdownMenu.Item>
										{/if}
										<DropdownMenu.Item onclick={() => replaceComponentType(index, 'block_2')}>
											Bloc 2
										</DropdownMenu.Item>
										<DropdownMenu.Item onclick={() => replaceComponentType(index, 'block_3')}>
											Bloc 3
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							{:else}
								<span class="min-w-0 flex-1 truncate text-sm font-medium">
									{componentLabel(component)}
								</span>
							{/if}
							{@render componentActions(index, componentLabel(component))}
						</div>
						<p class="text-xs text-muted-foreground">
							Contenu des {component.type === 'block_2' ? '2' : '3'} colonnes
						</p>
						<RecordViewLayoutEditor
							{fields}
							layout={component.children}
							fixedItems
							onChange={(children) =>
								updateComponent(index, { ...component, children } as ViewLayoutComponent)}
						/>
					</div>
				{/if}
			</div>
		{/each}
	</div>
{/if}
