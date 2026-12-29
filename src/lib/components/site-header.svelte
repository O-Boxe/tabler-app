<script lang="ts">
	import SidebarIcon from "@lucide/svelte/icons/sidebar";
	import * as Breadcrumb from "#lib/components/ui/breadcrumb/index.js";
	import * as Sidebar from "#lib/components/ui/sidebar/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import { Separator } from "#lib/components/ui/separator/index.js";
	import SearchForm from "./search-form.svelte";
	import NavUser from "./nav-user.svelte";
	import LogoWithText from "./logo-with-text.svelte";
	import { page } from "$app/state";
	import CustomTableViewSelector from "#lib/registry/custom-table-views/components/custom-table-view-selector.svelte";

	const sidebar = Sidebar.useSidebar();

    const data = {
        user: {
			name: "shadcn",
			email: "m@example.com",
			avatar: "/avatars/shadcn.jpg",
		},
    }
</script>

<header class="sticky top-0 left-0 z-50 flex w-full items-center border-b bg-background">
	<div class="flex h-(--header-height) w-full items-center gap-2 px-4">
		<Button class="size-8" variant="ghost" size="icon" onclick={sidebar.toggle}>
			<SidebarIcon />
		</Button>
        <Separator orientation="vertical" class="data-vertical:h-4 data-vertical:self-auto" />
        {#if page.params.table_uuid}
			<LogoWithText showText={false} />
			{#key page.params.table_uuid}
				<CustomTableViewSelector tableUuid={page.params.table_uuid} />
			{/key}
		{:else}
			<LogoWithText />
		{/if}
		<!-- <Breadcrumb.Root class="hidden sm:block">
			<Breadcrumb.List>
				<Breadcrumb.Item>
					<Breadcrumb.Link href="##">Build Your Application</Breadcrumb.Link>
				</Breadcrumb.Item>
				<Breadcrumb.Separator />
				<Breadcrumb.Item>
					<Breadcrumb.Page>Data Fetching</Breadcrumb.Page>
				</Breadcrumb.Item>
			</Breadcrumb.List>
		</Breadcrumb.Root> -->
		<!-- <SearchForm class="w-full sm:ms-auto sm:w-auto" /> -->

		<NavUser user={data.user} />
	</div>
</header>
