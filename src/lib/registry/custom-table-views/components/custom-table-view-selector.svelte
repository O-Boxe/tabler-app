<script lang="ts">
	import { Check, ChevronDown, Table2 } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu';
	import {
		customTableViews,
		customTableViewTypes
	} from '../custom-table-views-registry';
	import { DEFAULT_CUSTOM_TABLE_VIEW_UUID } from '../custom-table-view-type';

	interface Props {
		tableUuid: string;
		value?: string;
		onValueChange?: (viewUuid: string) => void;
	}

	let {
		tableUuid,
		value = $bindable(DEFAULT_CUSTOM_TABLE_VIEW_UUID),
		onValueChange
	}: Props = $props();

	const configuredViewsStore = customTableViews.selectAll();
	const viewTypesStore = customTableViewTypes.selectAll();

	let configuredViews = $derived(
		$configuredViewsStore.filter((view) => view.table_uuid === tableUuid)
	);
	let selectedView = $derived(configuredViews.find((view) => view.uuid === value));
	let selectedLabel = $derived(
		selectedView
			? ($viewTypesStore.find((type) => type.type === selectedView.type)?.label ??
					selectedView.type)
			: 'Vue par défaut'
	);

	function selectView(viewUuid: string) {
		value = viewUuid;
		onValueChange?.(viewUuid);
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		<Button variant="outline" size="sm" class="h-8 gap-2">
			<Table2 class="size-4" />
			<span>{selectedLabel}</span>
			<ChevronDown class="size-3.5 text-muted-foreground" />
		</Button>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="min-w-48">
		<DropdownMenu.Item onSelect={() => selectView(DEFAULT_CUSTOM_TABLE_VIEW_UUID)}>
			<Table2 class="size-4" />
			<span>Vue par défaut</span>
			{#if value === DEFAULT_CUSTOM_TABLE_VIEW_UUID || !selectedView}
				<Check class="ml-auto size-4" />
			{/if}
		</DropdownMenu.Item>

		{#if configuredViews.length > 0}
			<DropdownMenu.Separator />
			{#each configuredViews as view (view.uuid)}
				{@const definition = $viewTypesStore.find((type) => type.type === view.type)}
				<DropdownMenu.Item onSelect={() => selectView(view.uuid)}>
					<Table2 class="size-4" />
					<span>{definition?.label ?? view.type}</span>
					{#if value === view.uuid}
						<Check class="ml-auto size-4" />
					{/if}
				</DropdownMenu.Item>
			{/each}
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>
