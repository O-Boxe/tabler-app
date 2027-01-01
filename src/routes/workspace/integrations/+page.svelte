<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import Plug from '@lucide/svelte/icons/plug';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { localizeHref, path } from '../../../lib/path';
	import { integrations } from '#lib/registry/integrations/integrations-registry';
	import { Cable } from '@lucide/svelte';

	const availableIntegrations = $derived(integrations.getAll());
</script>

<div class="flex w-full justify-center p-4 pt-12">
	<div class="flex w-full max-w-4xl flex-col gap-6">
		<div class="flex items-center gap-3">
			<div class="flex size-10 items-center justify-center rounded-lg border bg-muted/40">
				<Cable class="size-5" />
			</div>
			<div>
				<h1 class="text-xl font-semibold">Intégrations</h1>
				<p class="text-sm text-muted-foreground">Connectez Tabler aux services que vous utilisez au quotidien.</p>
			</div>
		</div>

		{#if availableIntegrations.length}
			<div class="grid gap-3 sm:grid-cols-2">
				{#each availableIntegrations as integration (integration.type)}
					<a href={localizeHref(`${path.home}/integrations/${integration.type}`)} class="block">
						<Card.Root class="h-full gap-0 rounded-lg p-4 transition-colors hover:bg-muted/50">
							<Card.Header class="flex flex-row items-center gap-3 p-0">
								<div class="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background p-2">
									<img src={integration.logo} alt={`Logo ${integration.name}`} class="size-full object-contain" />
								</div>
								<div class="min-w-0 flex-1">
									<Card.Title class="text-base">{integration.name}</Card.Title>
									<Card.Description class="mt-1 line-clamp-2">{integration.description}</Card.Description>
								</div>
								<ArrowRight class="size-4 shrink-0 text-muted-foreground" />
							</Card.Header>
						</Card.Root>
					</a>
				{/each}
			</div>
		{:else}
			<Card.Root class="items-center gap-3 border-dashed px-6 py-12 text-center shadow-none">
				<div class="flex size-12 items-center justify-center rounded-xl bg-muted">
					<Cable class="size-6 text-muted-foreground" />
				</div>
				<Card.Title class="text-base">Aucune intégration disponible</Card.Title>
				<Card.Description class="max-w-md">
					Les intégrations ajoutées à Tabler apparaîtront ici. Vous pourrez ensuite ouvrir chacune d'elles pour configurer sa connexion.
				</Card.Description>
			</Card.Root>
		{/if}
	</div>
</div>
