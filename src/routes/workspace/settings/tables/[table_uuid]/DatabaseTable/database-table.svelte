<script>
	import DatabaseTableBottomBar from "./database-table-bottom-bar.svelte";
	import DatabaseTableContent from "./database-table-content.svelte";
	import DatabaseTableTopBar from "./database-table-top-bar.svelte";


    let ctx = $state({
        columns:[
            {
                name:"test",
                width:200
            }
        ]
    })
</script>


<DatabaseTableTopBar bind:ctx></DatabaseTableTopBar>

<DatabaseTableContent bind:ctx></DatabaseTableContent>

<DatabaseTableBottomBar bind:ctx></DatabaseTableBottomBar>