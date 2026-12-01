<script>
	import { onMount } from "svelte";
	import DatabaseTable from "./DatabaseTable/database-table.svelte";
	import { post } from "#lib/api.js";
	import { customTables } from "#lib/registry/custom-tables/custom-tables-registry.ts";
	import { page } from "$app/state";

	const targetTable = $derived(customTables.select(page.params.table_uuid))
</script>
{#if $targetTable}
	<div class="flex flex-col w-full h-full flex-1 overflow-auto">
		<DatabaseTable table={$targetTable}></DatabaseTable>
	</div>
{/if}