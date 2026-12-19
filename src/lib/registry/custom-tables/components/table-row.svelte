<script>
	import Columns2 from '@lucide/svelte/icons/columns-2';
	import FingerprintPattern from '@lucide/svelte/icons/fingerprint-pattern';
	import CircleDot from '@lucide/svelte/icons/circle-dot';

	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	import { localizeHref, path } from '../../../../lib/path';

	let { table } = $props();
</script>

{#key table}
	<a
		href={localizeHref(`${path.home}/tables/${table.uuid}`)}
		class="flex justify-between gap-x-1 rounded-2xl px-3 py-2 hover:bg-muted"
	>
		<h5>{table.plural_name}</h5>
		<div class="flex items-center gap-x-3">
			{@render stat(table.custom_fields.length, 'total_fields')}
			{@render stat(table.custom_fields.filter((c) => c.is_required).length, 'require_fields')}
			{@render stat(table.custom_fields.filter((c) => c.is_unique).length, 'unique_fields')}
		</div>
	</a>
{/key}

{#snippet stat(number, type)}
	<Tooltip.Provider>
		<Tooltip.Root>
			<Tooltip.Trigger class="flex items-center gap-x-1">
				<h6 class="text-secondary-foreground">{number}</h6>
				{#if type === 'total_fields'}
					<Columns2 class="size-4 text-muted-foreground"></Columns2>
				{:else if type === 'require_fields'}
					<CircleDot class="size-4 text-muted-foreground"></CircleDot>
				{:else if type === 'unique_fields'}
					<FingerprintPattern class="size-4 text-muted-foreground"></FingerprintPattern>
				{/if}
			</Tooltip.Trigger>
			<Tooltip.Content>
				<h6>
					{#if type === 'total_fields'}
						Nombre de colonne
					{:else if type === 'require_fields'}
						Nombre de colonne obligatoire
					{:else if type === 'unique_fields'}
						Nombre de colonne unique
					{/if}
				</h6>
			</Tooltip.Content>
		</Tooltip.Root>
	</Tooltip.Provider>
{/snippet}
