<script lang="ts">
	import loader from '#lib/assets/loader.svg';
	let { class: className = '', ...props }: { class?: string; props?: any } = $props();
</script>

<img src={loader} class="size-7 {className}" {...props} />
