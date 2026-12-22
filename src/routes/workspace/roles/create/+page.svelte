<script>
	import { post } from '#lib/api.js';
	import { localizeHref, path } from '#lib/path.js';
	import { registerConstants } from '#lib/registry/constants/constant-registry.ts';
	import RoleEditor from '#lib/registry/roles/components/role-editor.svelte';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';

	async function submit(data) {
		try {
			await post('/roles', data);
            await registerConstants()

			goto(localizeHref(path.home + '/roles'));
		} catch (error) {
			toast.error('Erreur !', {
				description: 'Une erreur est survenue.'
			});
		}
	}
</script>

<div class="p-3">
	<RoleEditor onSubmit={submit}></RoleEditor>
</div>
