<script>
	import { post } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { Plus, Check, X } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';

	let { ctx = $bindable(null), addMode = $bindable(false) } = $props();

</script>


<div class="sticky bottom-0 left-0 flex w-full flex-col border-t border-border">
	<div class="flex items-center justify-between p-1">
		<Button
			onclick={() => {
				addMode = true;
			}}
			variant="outline"
			size="xs"
			aria-label="éditer"
		>
			<Plus></Plus>
			Ajouter
		</Button>
		<h5>{ctx.table.plural_name}</h5>
	</div>
</div>
