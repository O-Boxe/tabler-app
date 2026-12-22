<script>
	import { onMount } from 'svelte';
	import DatabaseTable from './DatabaseTable/database-table.svelte';
	import { post } from '#lib/api.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { page } from '$app/state';

	const targetTable = $derived(customTables.select(page.params.table_uuid));
</script>

 {#key $targetTable}
        {#if $targetTable}
            <div class="flex h-full w-full flex-1 flex-col overflow-auto">
                <DatabaseTable table={$targetTable}></DatabaseTable>
            </div>
        {/if}
    {/key}
