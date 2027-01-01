<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { localizeHref, path } from '../../../../lib/path';
	import { integrations } from '#lib/registry/integrations/integrations-registry';

	const integration = $derived(integrations.get(page.params.integration));
	let loading = $state(true);
	let loadError = $state<string | null>(null);

	onMount(async () => {
		if (!integration) {
			await goto(localizeHref(`${path.home}/integrations`));
			return;
		}

		try {
			await integration.onLoad?.();
		} catch (error) {
			console.error(`Erreur lors du chargement de l'intégration ${integration.type} :`, error);
			loadError = "Impossible de charger les données de cette intégration.";
		} finally {
			loading = false;
		}
	});
</script>

<div class="flex w-full justify-center p-4 pt-8">
	<div class="flex w-full max-w-4xl flex-col gap-6">
		<a href={localizeHref(`${path.home}/integrations`)} class="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
			<ArrowLeft class="size-4" />
			Toutes les intégrations
		</a>

		{#if integration}
			<div class="flex items-center gap-3 border-b pb-5">
				<div class="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background p-2">
					<img src={integration.logo} alt={`Logo ${integration.name}`} class="size-full object-contain" />
				</div>
				<div class="min-w-0">
					<h1 class="text-xl font-semibold">{integration.name}</h1>
					<p class="text-sm text-muted-foreground">{integration.description}</p>
				</div>
			</div>

			{#if loading}
				<div class="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
					<Spinner />
					Chargement de l'intégration…
				</div>
			{:else if loadError}
				<div class="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{loadError}</div>
			{:else}
				{@const Configuration = integration.component}
				<Configuration />
			{/if}
		{/if}
	</div>
</div>
