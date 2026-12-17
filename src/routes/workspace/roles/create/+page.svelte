<script>
	import { post } from "#lib/api.js";
	import { path } from "#lib/path.js";
	import RoleEditor from "#lib/registry/roles/components/role-editor.svelte";
	import { goto } from "$app/navigation";
	import { toast } from "svelte-sonner";

    async function submit(data) {
        try {
            await post("/roles", data)

            goto(path.home + "/roles")
        } catch (error) {
            toast.error("Erreur !", {
                description:"Une erreur est survenue."
            })
        }
    }

</script>
<div class="p-3">
    <RoleEditor onSubmit={submit}></RoleEditor>
</div>