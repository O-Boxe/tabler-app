<script>
	import * as Card from '#lib/components/ui/card/index.js';
	import Sheet from '@lucide/svelte/icons/sheet';
	import IdCardLanyard from '@lucide/svelte/icons/id-card-lanyard';
	import GraphHub from '@lucide/svelte/icons/graph-hub';
	import PanelLeft from '@lucide/svelte/icons/panel-left';
	import { path } from '../../../lib/path';
	import { localizeHref } from '../../../lib/path';
	import { DoorOpen, Settings2Icon, Package, FileTextSparkles, Plug, Cable } from '@lucide/svelte';

  let editor;
</script>

<div class="flex w-full items-center justify-center p-3 pt-30">
	<div class="flex flex-col w-full max-w-xl gap-y-3">
		<div class="flex items-center gap-2">
					<Settings2Icon class="size-5" />
					<h1 class="text-xl font-semibold">Paramètres</h1>
				</div>
		<div class="grid w-full grid-cols-2 max-sm:grid-cols-1 gap-3">
			<a href={localizeHref(`${path.home}/tables`)}>
				<Card.Root class="w-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<Sheet class="text-green-500"></Sheet>
						</div>
						<h4>Tableaux</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">
							Géré la structure de vos données. Concevez les tableaux qui vont stocker toute vos
							données.
						</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
			<a href={localizeHref(`${path.home}/roles`)}>
				<Card.Root class="w-full min-h-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<IdCardLanyard class="text-red-500"></IdCardLanyard>
						</div>
						<h4>Roles</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">
							Géré les roles et leurs accès au tableaux de données.
						</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
			<a href={localizeHref(`${path.home}/constants`)}>
				<Card.Root class="w-full min-h-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<GraphHub class="text-blue-500"></GraphHub>
						</div>
						<h4>Constantes</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">
							Configuré des constante, des valeurs partagé (exemple : nom de mon entreprise) a injecté un peux partout.
						</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
			<a href={localizeHref(`${path.home}/navigation`)}>
				<Card.Root class="w-full min-h-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<PanelLeft class="text-yellow-500"></PanelLeft>
						</div>
						<h4>Navigation</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">
							Configuré la barre de navigation, Créée des groupes, caché des onglet,...
						</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
			<a href={localizeHref(`${path.home}/modules`)}>
				<Card.Root class="w-full min-h-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<Package class="text-orange-500"></Package>
						</div>
						<h4>Modules</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">Gérez et importez des modules pour ajouter des structures et des données à votre espace de travail.</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
			<a href={localizeHref(`${path.home}/portal-access`)}>
				<Card.Root class="w-full min-h-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<DoorOpen class="text-violet-500"></DoorOpen>
						</div>
						<h4>Accès au portail</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">
							Donnez à vos clients, contacts et travailleurs un accès personnalisé à vos tableaux, avec des autorisations adaptées à chacun.
						</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
			<a href={localizeHref(`${path.home}/integrations`)}>
				<Card.Root class="w-full min-h-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<Cable class="text-indigo-500" />
						</div>
						<h4>Intégrations</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">Connectez Tabler à vos services et outils externes.</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
			<a href={localizeHref(`${path.home}/pdf`)}>
				<Card.Root class="w-full min-h-full cursor-pointer gap-0 rounded-md p-3 hover:bg-muted">
					<Card.Header class="flex items-center gap-x-1 p-1">
						<div class="flex w-fit items-center justify-center rounded-sm border border-border p-1">
							<FileTextSparkles class="text-teal-500"></FileTextSparkles>
						</div>
						<h4>Template Pdf</h4>
					</Card.Header>
					<Card.Content class="p-3">
						<p class="text-muted-foreground">
							Démarqué vous avec des documents personalisé pour votre activité.
						</p>
					</Card.Content>
					<Card.Footer class="flex-col gap-2"></Card.Footer>
				</Card.Root>
			</a>
		</div>
	</div>
</div>