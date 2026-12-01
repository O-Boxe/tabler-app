<script lang="ts">
	import type { TextFieldConfig, TextFieldValue } from '../types';

	let {
		value,
		config,
		onChange
	}: {
		value: TextFieldValue;
		config: TextFieldConfig;
		onChange: (value: TextFieldValue) => void;
	} = $props();
</script>

{#if config.multiline}
	<div class="relative h-5 min-h-full w-full focus-within:z-20">
		<textarea
			class="block h-min max-h-full w-full min-w-0 resize-none overflow-hidden border-0 bg-transparent px-1.5 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:absolute focus:top-0 focus:left-0 focus:z-30 focus:h-32 focus:min-h-32 focus:w-[min(320px,80vw)] focus:min-w-[min(320px,80vw)] focus:resize focus:overflow-auto focus:border focus:border-ring focus:bg-background focus:shadow-md focus:ring-2 focus:ring-ring/50"
			{value}
			placeholder={config.placeholder}
			minlength={config.min_length}
			maxlength={config.max_length}
			oninput={(event) => onChange(event.currentTarget.value)}></textarea>
	</div>
{:else}
	<input
		type="text"
		class="h-full min-h-full w-full min-w-0 border-0 bg-transparent px-1.5 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:relative focus:z-10 focus:border focus:border-ring focus:bg-background focus:ring-1 focus:ring-ring/50"
		{value}
		placeholder={config.placeholder}
		minlength={config.min_length}
		maxlength={config.max_length}
		oninput={(event) => onChange(event.currentTarget.value)}
	/>
{/if}
