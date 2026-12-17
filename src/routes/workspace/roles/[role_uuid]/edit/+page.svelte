<script>
	import { get, put } from '#lib/api.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { IdCardLanyard } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { path } from '#lib/path.js';
	import { page } from '$app/state';
	import RoleEditor from '#lib/registry/roles/components/role-editor.svelte';
	import { goto } from '$app/navigation';
	import AppLoader from '#lib/components/app-loader.svelte';

	let role = $state(null);

	onMount(async () => {
		try {
			role = await get('/roles/' + page.params.role_uuid);
			console.log(role);
		} catch (error) {
            role = false
			toast.error('Erreur !', {
				description: 'Erreur lors de la récuperation des roles.'
			});
		}
	});
    async function submit(data) {
        try {
            await put("/roles/" + role.uuid, data)

            goto(path.home + "/roles/" + role.uuid)
        } catch (error) {
            toast.error("Erreur !", {
                description:"Une erreur est survenue."
            })
        }
    }
</script>

{#if role === null}
	<div class="flex h-full w-full items-center justify-center">
		<AppLoader></AppLoader>
	</div>
{:else if role === false}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<IdCardLanyard />
			</Empty.Media>
			<Empty.Title>Role introuvable !</Empty.Title>
			<Empty.Description>
				Une erreur s'est produite.
			</Empty.Description>
		</Empty.Header>
		<Empty.Content class="flex-row justify-center gap-2">
			<Button
            variant="link"
				href="{path.home}/roles">retourner a la liste des roles</Button
			>
		</Empty.Content>
		<!-- <Button variant="link" href="##" class="text-muted-foreground" size="sm">
		Learn More <ArrowUpRightIcon />
	</Button> -->
	</Empty.Root>
{:else}
	<div class="flex w-full flex-col p-2">
		<RoleEditor
            onSubmit={submit}
            uuid={role.uuid}
            name={role.name}
	        normalized_name={role.normalized_name}
	        slug={role.slug}
	        table_roles={role.table_roles}
        ></RoleEditor>
	</div>
{/if}
