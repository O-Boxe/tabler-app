<script lang="ts">
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import {
		Settings2, Edit, Link2, DoorOpen, FileTextSparkles, CircleGauge,
		Filter, Download, FileDown, CopyPlus, Eraser, Trash2
	} from '@lucide/svelte';

	let {
		onGeneral,
		onRelation,
		onPortalAccess,
		onPdfMappings,
		onFilterPerformance,
		onImport,
		onExport,
		onDuplicate,
		onClear,
		onDelete
	}: {
		onGeneral?: () => void;
		onRelation?: () => void;
		onPortalAccess?: () => void;
		onPdfMappings?: () => void;
		onFilterPerformance?: () => void;
		onImport?: () => void;
		onExport?: () => void;
		onDuplicate?: () => void;
		onClear?: () => void;
		onDelete?: () => void;
	} = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="icon-xs" aria-label="Paramètres de la table">
				<Settings2 />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content side="top" align="start" class="w-48">
		{#if onExport}<DropdownMenu.Item onclick={onExport}><Download />Exporter en CSV</DropdownMenu.Item>{/if}
		{#if onImport}<DropdownMenu.Item onclick={onImport}><FileDown />Importer</DropdownMenu.Item>{/if}
		<DropdownMenu.Separator />
		<DropdownMenu.Item onclick={onGeneral}><Edit />Général</DropdownMenu.Item>
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger><CircleGauge />Performance</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent>
				<DropdownMenu.Item onclick={onFilterPerformance}><Filter />Filtres</DropdownMenu.Item>
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger><Settings2 />Configuration</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent>
				{#if onRelation}<DropdownMenu.Item onclick={onRelation}><Link2 />Relation</DropdownMenu.Item>{/if}
				{#if onPortalAccess}<DropdownMenu.Item onclick={onPortalAccess}><DoorOpen />Accès au portail</DropdownMenu.Item>{/if}
				{#if onPdfMappings}<DropdownMenu.Item onclick={onPdfMappings}><FileTextSparkles />Relier les PDF</DropdownMenu.Item>{/if}
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
		<DropdownMenu.Separator />
		<DropdownMenu.Item onclick={onDuplicate}><CopyPlus />Dupliquer la table</DropdownMenu.Item>
		<DropdownMenu.Item onclick={onClear}><Eraser />Vider la table</DropdownMenu.Item>
		<DropdownMenu.Item variant="destructive" onclick={onDelete}><Trash2 />Supprimer la table</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
