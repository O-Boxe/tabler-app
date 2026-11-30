<script lang="ts">
	import Trash2Icon from "@lucide/svelte/icons/trash-2";
	import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";
	import { buttonVariants } from "#lib/components/ui/button/index.js";


	let { open = $bindable(false), confirm = () => {} } = $props();
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media
				class="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive"
			>
				<Trash2Icon />
			</AlertDialog.Media>
			<AlertDialog.Title>Supprimer ce champs ?</AlertDialog.Title>
			<AlertDialog.Description>
				Cette action aura comme conséquence la supression de la colonne et de toute les informations contenue dans celle ci.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline">Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={()=>{confirm()}}>Supprimer</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
