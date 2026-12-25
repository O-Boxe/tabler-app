<script lang="ts">
	import { Package, Upload } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import ModuleImportDialog from '#lib/registry/custom-tables/components/module-import-dialog.svelte';

	let importOpen = $state(false);
</script>

<ModuleImportDialog bind:open={importOpen} />

<div class="flex w-full items-center justify-center p-3 pt-30">
	<div class="flex w-full max-w-4xl flex-col gap-6">
		<div class="flex items-center justify-between gap-4">
			<div class="flex items-center gap-2">
				<Package class="size-5" />
				<h1 class="text-xl font-semibold">Modules</h1>
			</div>
			<Button onclick={() => (importOpen = true)}>
				<Upload class="mr-2 size-4" />
				Importer un module
			</Button>
		</div>
	</div>
</div>
