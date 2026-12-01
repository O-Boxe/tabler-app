<script lang="ts">
  import * as Sidebar from "#lib/components/ui/sidebar/index.js";
  import AppSidebar from "#lib/components/app-sidebar.svelte";
  import SiteHeader from "#lib/components/site-header.svelte";

  let {children} = $props()
</script>

<div class="h-dvh [--header-height:calc(--spacing(14))]">
  <Sidebar.Provider class="flex h-full min-h-0 flex-col">
    <SiteHeader />
    <div class="flex min-h-0 flex-1">
      <AppSidebar />
      <Sidebar.Inset class="min-h-0 overflow-auto">
        <div class="flex min-h-0 flex-1 flex-col">
            {@render children()}
        </div>
      </Sidebar.Inset>
    </div>
  </Sidebar.Provider>
</div>
