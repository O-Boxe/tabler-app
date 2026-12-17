<script>
	import './layout.css';
	import favicon from '#lib/assets/favicon.png';
	import { onMount } from 'svelte';
	import { get } from '../lib/api';
	import { user } from '#lib/user.js';
	import Spinner from '../lib/components/ui/spinner/spinner.svelte';
	import { customTables, registerCustomTables } from '../lib/registry/custom-tables/custom-tables-registry';
	import { customTableFields } from '../lib/registry/custom-table-fields/custom-table-fields-registry';
	import { registerDefaultFieldType } from '../lib/registry/custom-table-fields/custom-table-field-types-registry';
	import { Toaster } from 'svelte-sonner';
	import AppLoader from '#lib/components/app-loader.svelte';

	let { children } = $props();

    let loading = $state(true)

	onMount(async () => {
        loading = true
		try {
            user.set(await get('auth/session'))

            registerCustomTables()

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
        <AppLoader></AppLoader>
    </div>
{:else}
    {@render children()}
{/if}

<Toaster />
