<script lang="ts" module>
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import BotIcon from '@lucide/svelte/icons/bot';
	import CommandIcon from '@lucide/svelte/icons/command';
	import FrameIcon from '@lucide/svelte/icons/frame';
	import LifeBuoyIcon from '@lucide/svelte/icons/life-buoy';
	import MapIcon from '@lucide/svelte/icons/map';
	import PieChartIcon from '@lucide/svelte/icons/pie-chart';
	import SendIcon from '@lucide/svelte/icons/send';
	import Settings2Icon from '@lucide/svelte/icons/settings-2';
	import SquareTerminalIcon from '@lucide/svelte/icons/square-terminal';
	import { localizeHref, path } from '../path';

	const data = {
		navMain: [
			{
				title: 'Settings',
				url: localizeHref(`${path.home}/settings`),
				icon: Settings2Icon,
				items: [
					{
						icon: Sheet,
						title: 'Tableaux',
						url: localizeHref(`${path.home}/tables`)
					},
					{
						icon: IdCardLanyard,
						title: 'Roles',
						url: localizeHref(`${path.home}/roles`)
					},
					{
						icon: GraphHub,
						title: 'Constantes',
						url: localizeHref(`${path.home}/constants`)
					},
					{
						icon: PanelLeft,
						title: 'Navigation',
						url: localizeHref(`${path.home}/navigation`)
					},
					{
						icon: DoorOpen,
						title: 'Accès au portail',
						url: localizeHref(`${path.home}/portal-access`)
					}
				]
			}
		],
		navSecondary: [
			{
				title: 'Support',
				url: '#',
				icon: LifeBuoyIcon
			},
			{
				title: 'Feedback',
				url: '#',
				icon: SendIcon
			}
		],
		projects: [
			{
				name: 'Design Engineering',
				url: '#',
				icon: FrameIcon
			},
			{
				name: 'Sales & Marketing',
				url: '#',
				icon: PieChartIcon
			},
			{
				name: 'Travel',
				url: '#',
				icon: MapIcon
			}
		]
	};
</script>

<script lang="ts">
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import NavMain from './nav-main.svelte';
	import NavCustomTables from './nav-custom-tables.svelte';
	import NavDashboardSheets from './nav-dashboard-sheets.svelte';
	import NavProjects from './nav-projects.svelte';
	import NavSecondary from './nav-secondary.svelte';
	import NavUser from './nav-user.svelte';
	import type { ComponentProps } from 'svelte';
	import LogoWithText from './logo-with-text.svelte';
	import { DoorOpen, GraphHub, IdCardLanyard, PanelLeft, Sheet, Package } from '@lucide/svelte';

	let { ref = $bindable(null), ...restProps }: ComponentProps<typeof Sidebar.Root> = $props();
</script>

<Sidebar.Root
	bind:ref
	class="top-(--header-height) h-[calc(100svh_-_var(--header-height))]!"
	{...restProps}
>
	<Sidebar.Header>
		<!-- <Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg">
					{#snippet child({ props })}
						<a href="##" {...props}>
							<div
								class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
							>
								<CommandIcon class="size-4" />
							</div>
							<div class="grid flex-1 text-start text-sm leading-tight">
								<span class="truncate font-medium">Acme Inc</span>
								<span class="truncate text-xs">Enterprise</span>
							</div>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu> -->
	</Sidebar.Header>
	<Sidebar.Content>
		<NavCustomTables />
		<Sidebar.Group>
			<Sidebar.GroupLabel>Modules</Sidebar.GroupLabel>
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton tooltipContent="Modules">
						{#snippet child({ props })}
							<a href={localizeHref(`${path.home}/modules`)} {...props}>
								<Package />
								<span>Modules</span>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Group>
		<NavDashboardSheets />
		<NavMain items={data.navMain} />
		<!-- <NavProjects projects={data.projects} /> -->
		<!-- <NavSecondary items={data.navSecondary} class="mt-auto" /> -->
	</Sidebar.Content>
</Sidebar.Root>
