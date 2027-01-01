<script>
	import './layout.css';
	import favicon from '#lib/assets/favicon.png';
	import { onMount } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { get } from '../lib/api';
	import { setPortalContextFromPath } from '../lib/portal-context';
	import { user } from '#lib/user.js';
	import Spinner from '../lib/components/ui/spinner/spinner.svelte';
	import {
		customTables,
		registerCustomTables
	} from '../lib/registry/custom-tables/custom-tables-registry';
	import { customTableFields } from '../lib/registry/custom-table-fields/custom-table-fields-registry';
	import { registerDefaultFieldType } from '../lib/registry/custom-table-fields/custom-table-field-types-registry';
	import { registerConstants } from '../lib/registry/constants/constant-registry.ts';
	import { registerIntegrations } from '../lib/registry/integrations/integrations-registry';
	import { Toaster } from 'svelte-sonner';
	import AppLoader from '#lib/components/app-loader.svelte';
	import { localizeHref } from '#lib/path.js';
	import { page } from '$app/state';

	// Initialise immédiatement le contexte côté navigateur, avant les localizeHref du layout.
	if (typeof window !== 'undefined') {
		setPortalContextFromPath(window.location.pathname);
	}

	let { children } = $props();

	let loading = $state(true);

	const routeForUnlogged = [
		localizeHref('/'),
		localizeHref('/register'),
		localizeHref('/login')
	];

	// afterNavigate couvre le chargement initial et les navigations SPA.
	afterNavigate(() => {
		setPortalContextFromPath(page.url.pathname);
	});

	onMount(async () => {
		// Définit le contexte avant le premier appel API (auth/session).
		setPortalContextFromPath(window.location.pathname);
		loading = true;
		try {
			user.set(await get('auth/session'));

			registerCustomTables();
			registerDefaultFieldType();
			registerIntegrations();

			if ($user && routeForUnlogged.includes(page.url.pathname)) {
				goto(localizeHref('/workspace'));
			}
		} catch (error) {
			console.error('Erreur lors de la récupération de la session :', error);
		}

		loading = false;
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Tabler ERP</title>
</svelte:head>
{#if loading}
	<div class="flex w-full items-center justify-center p-1 pt-60">
		<AppLoader></AppLoader>
	</div>
{:else}
	{@render children()}
{/if}

<Toaster />
