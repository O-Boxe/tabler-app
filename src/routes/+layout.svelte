<script>
	import './layout.css';
	import favicon from '#lib/assets/favicon.png';
	import { onMount } from 'svelte';
	import { get } from '../lib/api';
	import { user } from '#lib/user.js';
	import Spinner from '../lib/components/ui/spinner/spinner.svelte';
	import { customTables } from '../lib/registry/custom-tables/custom-tables-registry';
	import { customTableFields } from '../lib/registry/custom-table-fields/custom-table-fields-registry';
	import { registerDefaultFieldType } from '../lib/registry/custom-table-fields/custom-table-field-types-registry';

	let { children } = $props();

    let loading = $state(true)

	onMount(async () => {
        loading = true
		try {
            user.set(await get('auth/session'))

            const tables = await get("/custom-tables?include=fields")

            customTables.registerMany(tables)
            
            
            for (const table of tables) {
                customTableFields.registerMany(table.custom_fields)
            }

			registerDefaultFieldType()
            
            
		} catch (error) {
			console.error('Erreur lors de la récupération de la session :', error);
		}
        

        loading = false
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>
{#if loading}
    <div class="flex w-full p-1 pt-60 items-center justify-center">
        <Spinner class="size-8"></Spinner>
    </div>
{:else}
    {@render children()}
{/if}
