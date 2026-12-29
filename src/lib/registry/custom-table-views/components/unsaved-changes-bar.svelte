<script lang="ts">
	import Button from '#lib/components/ui/button/button.svelte';
	import { Check, X, LoaderCircle, AlertCircle } from '@lucide/svelte';

	let { hasChanges = false, saving = false, onCancel, onSave } = $props();
</script>

{#if hasChanges}
	<div class="flex items-center justify-between gap-3 border-b border-border bg-background px-3 py-2">
		<div class="flex min-w-0 items-center gap-2 text-sm text-orange-600 dark:text-orange-400">
			<AlertCircle class="size-4 shrink-0" />
			<span>Vous avez des modifications non sauvegardées</span>
		</div>
		<div class="flex shrink-0 items-center gap-1">
			<Button size="xs" variant="outline" onclick={onCancel} disabled={saving}>
				<X class="size-3.5" />Annuler
			</Button>
			<Button size="xs" onclick={onSave} disabled={saving}>
				{#if saving}<LoaderCircle class="size-3.5 animate-spin" />{:else}<Check class="size-3.5" />{/if}
				{saving ? 'Sauvegarde…' : 'Sauvegarder'}
			</Button>
		</div>
	</div>
{/if}
