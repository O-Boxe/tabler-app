<script lang="ts">
  import * as Sidebar from "#lib/components/ui/sidebar/index.js";
  import AppSidebar from "#lib/components/app-sidebar.svelte";
  import SiteHeader from "#lib/components/site-header.svelte";

  let {children} = $props()
</script>

<div class="[--header-height:calc(--spacing(14))]">
  <Sidebar.Provider class="flex flex-col">
    <SiteHeader />
    <div class="flex flex-1">
      <AppSidebar />
      <Sidebar.Inset>
        <div class="flex flex-col">
            {@render children()}
        </div>
      </Sidebar.Inset>
    </div>
  </Sidebar.Provider>
</div>
