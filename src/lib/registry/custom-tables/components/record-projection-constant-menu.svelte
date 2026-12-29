<script lang="ts">
	import { onMount } from 'svelte';
	import { ChevronRight, Braces } from '@lucide/svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { get } from '#lib/api.js';
	import { constants } from '#lib/registry/constants/constant-registry';
	import type { Constant } from '#lib/registry/constants/constant-type';

	type ConstantGroup = { uuid: string; name: string; normalized_name?: string; slug?: string };

	let { onSelect }: { onSelect: (path: string) => void } = $props();
	let groups = $state<ConstantGroup[]>([]);
	let constantItems = $state<Constant[]>([]);
	let loading = $state(true);

	const generalConstants = $derived(constantItems.filter((item) => !item.group_uuid));
	const groupedConstants = $derived(groups.map((group) => ({
		group,
		items: constantItems.filter((item) => item.group_uuid === group.uuid)
	})).filter(({ items }) => items.length > 0));

	onMount(async () => {
		try {
			const [loadedGroups, loadedConstants] = await Promise.all([
				get('/constant-groups'),
				get('/constants')
			]);
			groups = loadedGroups ?? [];
			constantItems = loadedConstants ?? [];
			constants.registerMany(constantItems);
		} finally {
			loading = false;
		}
	});

	function constantPath(item: Constant, group?: ConstantGroup) {
		if (!group) return item.normalized_name;
		return `${group.normalized_name ?? group.slug ?? group.uuid}.${item.normalized_name}`;
	}
</script>

<DropdownMenu.Sub>
	<DropdownMenu.SubTrigger>
		<Braces class="me-2 size-4 text-muted-foreground" />
		Constantes
	</DropdownMenu.SubTrigger>
	<DropdownMenu.SubContent class="max-h-80 min-w-56 overflow-y-auto">
		{#if loading}
			<div class="px-2 py-2 text-xs text-muted-foreground">Chargement des constantes…</div>
		{:else}
			{#if generalConstants.length > 0}
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>Général</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="max-h-72 min-w-48 overflow-y-auto">
						{#each generalConstants as item (item.uuid)}
							<DropdownMenu.Item onSelect={() => onSelect(constantPath(item))}>{item.name}</DropdownMenu.Item>
						{/each}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
			{/if}
			{#each groupedConstants as entry (entry.group.uuid)}
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>{entry.group.name}</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="max-h-72 min-w-48 overflow-y-auto">
						{#each entry.items as item (item.uuid)}
							<DropdownMenu.Item onSelect={() => onSelect(constantPath(item, entry.group))}>{item.name}</DropdownMenu.Item>
						{/each}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
			{/each}
			{#if generalConstants.length === 0 && groupedConstants.length === 0}
				<div class="px-2 py-2 text-xs text-muted-foreground">Aucune constante disponible.</div>
			{/if}
		{/if}
	</DropdownMenu.SubContent>
</DropdownMenu.Sub>
