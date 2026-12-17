<script>
	import { get, patch } from '#lib/api.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { IdCardLanyard } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { path } from '#lib/path.js';
	import AppLoader from '#lib/components/app-loader.svelte';

	let roles = $state(null);

	onMount(async () => {
		try {
			roles = await get('/roles');
			console.log(roles);
		} catch (error) {
			toast.error('Erreur !', {
				description: 'Erreur lors de la récuperation des roles.'
			});
		}
	});
</script>

{#if roles === null}
	<div class="flex h-full w-full items-center justify-center">
		<AppLoader></AppLoader>
	</div>
{:else if roles.length <= 0}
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
			<Button
				href="{path.home}/roles/create"
				onclick={() => {
					open = true;
				}}>Créer un role</Button
			>
		</Empty.Content>
		<!-- <Button variant="link" href="##" class="text-muted-foreground" size="sm">
		Learn More <ArrowUpRightIcon />
	</Button> -->
	</Empty.Root>
{:else}
	<div class="flex flex-col items-center w-full p-2">
        <div class="w-full flex items-center gap-x-1 justify-between mb-2">
            <h3>Roles</h3>
        </div>
		{#each roles as role}
			<a href="{path.home}/roles/{role.uuid}" class="flex w-full max-w-150 py-1 px-2 rounded-md hover:bg-muted cursor-pointer">
				<p class="font-medium">{role.name}</p>
			</a>
		{/each}
	</div>
{/if}

