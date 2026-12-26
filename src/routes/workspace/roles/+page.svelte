<script>
	import { get, patch } from '#lib/api.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { IdCardLanyard, Plus } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { localizeHref, path } from '#lib/path.js';
	import AppLoader from '#lib/components/app-loader.svelte';
	import { roles as rolesRegistry } from '#lib/registry/roles/roles-registry.ts';

	let roles = rolesRegistry.selectAll();
</script>

{#if $roles === null}
	<div class="flex h-full w-full items-center justify-center">
		<AppLoader></AppLoader>
	</div>
{:else if $roles.length <= 0}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<IdCardLanyard />
			</Empty.Media>
			<Empty.Title>Aucun roles</Empty.Title>
			<Empty.Description>
				Vous n'avez pour l'instant aucun roles. Commencer par créer un role.
			</Empty.Description>
		</Empty.Header>
		<Empty.Content class="flex-row justify-center gap-2">
			<Button href={localizeHref(`${path.home}/roles/create`)}>Créer un role</Button>
		</Empty.Content>
		<!-- <Button variant="link" href="##" class="text-muted-foreground" size="sm">
		Learn More <ArrowUpRightIcon />
	</Button> -->
	</Empty.Root>
{:else}
	<div class="flex w-full flex-col items-center justify-center p-3 pt-30">
		<div class="flex w-full max-w-xl flex-col items-center">
			<div class="mb-2 flex w-full items-center justify-between gap-y-3">
				<div class="flex items-center gap-2">
					<IdCardLanyard class="size-5 text-red-500" />
					<h1 class="text-xl font-semibold">Roles</h1>
				</div>
				<Button href={localizeHref(`${path.home}/roles/create`)}>
					<Plus></Plus>
					Ajouter
				</Button>
			</div>
			{#each $roles as role}
				<a
					href={localizeHref(`${path.home}/roles/${role.uuid}`)}
					class="flex w-full max-w-150 cursor-pointer rounded-md px-2 py-1 hover:bg-muted"
				>
					<p class="font-medium">{role.name}</p>
				</a>
			{/each}
		</div>
	</div>
{/if}
