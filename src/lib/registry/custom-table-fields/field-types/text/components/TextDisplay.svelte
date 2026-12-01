<script lang="ts">
	import type { TextFieldConfig, TextFieldValue } from '../types';

	let {
		value,
		config
	}: {
		value: TextFieldValue;
		config: TextFieldConfig;
	} = $props();
</script>

{#if value.length > 0}
	<span class:whitespace-pre-wrap={config.multiline} class="break-words text-sm">{value}</span>
{:else}
	<span class="text-muted-foreground text-sm">{config.placeholder}</span>
{/if}
