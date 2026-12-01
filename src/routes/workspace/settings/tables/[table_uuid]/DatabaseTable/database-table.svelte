<script>
	import { onMount } from "svelte";
	import { get } from "../../../../../../lib/api";
	import DatabaseTableBottomBar from "./database-table-bottom-bar.svelte";
	import DatabaseTableContent from "./database-table-content.svelte";
	import DatabaseTableTopBar from "./database-table-top-bar.svelte";

    let {
        table
    } = $props()

    let addMode = $state(false)

    let rows = $state(null)

    let ctx = $state({
        table,
        columns:table.custom_fields,
        reload:async ()=>{
            const request = await get(`/custom-tables/${table.uuid}/records`);

		    rows = [...request];
        }
    })

    onMount(()=>{
        ctx.reload()
    })
</script>


<DatabaseTableTopBar bind:ctx bind:addMode></DatabaseTableTopBar>

<DatabaseTableContent bind:ctx bind:rows></DatabaseTableContent>

<DatabaseTableBottomBar bind:ctx bind:addMode tableName={table.plural_name}></DatabaseTableBottomBar>