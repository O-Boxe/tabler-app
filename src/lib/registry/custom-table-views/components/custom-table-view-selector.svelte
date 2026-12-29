<script lang="ts">
	import { Check, ChevronDown, Plus, Table2 } from '@lucide/svelte';
	import { selectedCustomTableViewUuid } from '../custom-table-views-registry';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu';
	import {
		customTableViews,
		customTableViewTypes
	} from '../custom-table-views-registry';
	import { getDefaultCustomTableViewUuid } from '../custom-table-view-type';

	interface Props {
		tableUuid: string;
		value?: string;
		onValueChange?: (viewUuid: string) => void;
	}

	let {
		tableUuid,
		value = $bindable(getDefaultCustomTableViewUuid(tableUuid)),
		onValueChange
	}: Props = $props();

	const configuredViewsStore = customTableViews.selectAll();
	const viewTypesStore = customTableViewTypes.selectAll();

	$effect(() => {
		const selectedUuid = $selectedCustomTableViewUuid;
		if (selectedUuid) value = selectedUuid;
	});

	let configuredViews = $derived(
		$configuredViewsStore.filter((view) => view.table_uuid === tableUuid)
	);
	let selectedView = $derived(configuredViews.find((view) => view.uuid === value));
	let selectedDefinition = $derived(
		selectedView ? $viewTypesStore.find((type) => type.type === selectedView.type) : null
	);
	let selectedLabel = $derived(selectedDefinition?.label ?? 'Vue par défaut');

	function selectView(viewUuid: string) {
		value = viewUuid;
		selectedCustomTableViewUuid.set(viewUuid);
		onValueChange?.(viewUuid);
	}

	function createView(type: string) {
		const viewUuid = crypto.randomUUID();
		customTableViews.register({
			uuid: viewUuid,
			table_uuid: tableUuid,
			type,
			props: {}
		});
		selectView(viewUuid);
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		<Button variant="outline" size="sm" class="h-8 gap-2">
			{#if selectedDefinition}
				{@const SelectedIcon = selectedDefinition.icon}
				<SelectedIcon class="size-4" />
			{:else}
				<Table2 class="size-4" />
			{/if}
			<span>{selectedLabel}</span>
			<ChevronDown class="size-3.5 text-muted-foreground" />
		</Button>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="min-w-48">
		<DropdownMenu.Item onSelect={() => selectView(getDefaultCustomTableViewUuid(tableUuid))}>
			<Table2 class="size-4" />
			<span>Vue par défaut</span>
			{#if value === getDefaultCustomTableViewUuid(tableUuid) || !selectedView}
				<Check class="ml-auto size-4" />
			{/if}
		</DropdownMenu.Item>

		{#if configuredViews.length > 0}
			<DropdownMenu.Separator />
			{#each configuredViews as view (view.uuid)}
				{@const definition = $viewTypesStore.find((type) => type.type === view.type)}
				<DropdownMenu.Item onSelect={() => selectView(view.uuid)}>
					{#if definition}
						{@const ViewIcon = definition.icon}
						<ViewIcon class="size-4" />
					{:else}
						<Table2 class="size-4" />
					{/if}
					<span>{definition?.label ?? view.type}</span>
					{#if value === view.uuid}
						<Check class="ml-auto size-4" />
					{/if}
				</DropdownMenu.Item>
			{/each}
		{/if}
		<DropdownMenu.Separator />
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<Plus class="size-4" />
				<span>Créer une nouvelle vue</span>
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="min-w-48">
				{#each $viewTypesStore as type (type.type)}
					<DropdownMenu.Item onSelect={() => createView(type.type)}>
						{@const ViewIcon = type.icon}
						<ViewIcon class="size-4" />
						<span>{type.label}</span>
					</DropdownMenu.Item>
				{/each}
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
	</DropdownMenu.Content>
</DropdownMenu.Root>
