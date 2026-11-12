<script>
    import {Plus} from "@lucide/svelte"

    let {ctx} = $props()
</script>

<div class="sticky top-[57px] flex items-center border-b border-border bg-muted">
    {#each ctx.columns as column}
        {@render columnHead(column)}
    {/each}
    <div class="group h-full w-auto aspect-1/1 flex items-center justify-center border-r border-border cursor-pointer">
        <Plus class="size-4 text-muted-foreground group-hover:text-foreground"></Plus>
    </div>
</div>



{#snippet columnHead(column)}
    <div style="--width:{column.width}px;" class="w-(--width) flex shrink-0 gap-x-1 px-2 py-1 border-r border-border">
        <h5 class="text-muted-foreground">{column.name}</h5>
    </div>
{/snippet}
