<script>
	import DatabaseTableBottomBar from "./database-table-bottom-bar.svelte";
	import DatabaseTableContent from "./database-table-content.svelte";
	import DatabaseTableTopBar from "./database-table-top-bar.svelte";

    let {
        table
    } = $props()

    let ctx = $state({
        columns:table.custom_fields
    })
</script>


<DatabaseTableTopBar bind:ctx></DatabaseTableTopBar>

<DatabaseTableContent bind:ctx></DatabaseTableContent>

<DatabaseTableBottomBar bind:ctx></DatabaseTableBottomBar>