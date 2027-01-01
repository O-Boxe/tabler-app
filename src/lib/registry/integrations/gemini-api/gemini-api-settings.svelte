<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Check, CircleCheck, KeyRound, LoaderCircle, Plus, ShieldCheck, Star, Trash2, Zap } from '@lucide/svelte';
	import { del, get, post, put } from '#lib/api.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	type GeminiConnection = {
		uuid: string;
		name: string;
		model: string;
		is_default: boolean;
		is_enabled: boolean;
		masked_api_key?: string;
	};

	let connections = $state<GeminiConnection[]>([]);
	let name = $state('');
	let apiKey = $state('');
	let loading = $state(true);
	let saving = $state(false);
	let busyId = $state<string | null>(null);

	function errorMessage(error: any) {
		return error?.response?.data?.error ?? error?.response?.data?.message ?? 'Une erreur est survenue.';
	}

	async function loadConnections() {
		loading = true;
		try {
			connections = await get('/integrations/google-gemini/connections') as GeminiConnection[];
		} catch (error) {
			toast.error('Impossible de charger les connexions Gemini', { description: errorMessage(error) });
		} finally {
			loading = false;
		}
	}

	onMount(() => { void loadConnections(); });

	async function addConnection() {
		if (!name.trim() || !apiKey.trim()) {
			toast.error('Indiquez un nom et une clé API.');
			return;
		}
		saving = true;
		try {
			await post('/integrations/google-gemini/connections', { name: name.trim(), api_key: apiKey.trim() });
			name = '';
			apiKey = '';
			toast.success('Connexion Gemini ajoutée');
			await loadConnections();
		} catch (error) {
			toast.error('Ajout impossible', { description: errorMessage(error) });
		} finally {
			saving = false;
		}
	}

	async function makeDefault(connection: GeminiConnection) {
		busyId = connection.uuid;
		try {
			await put(`/integrations/google-gemini/connections/${connection.uuid}/default`, {});
			toast.success(`« ${connection.name} » est maintenant la connexion par défaut`);
			await loadConnections();
		} catch (error) {
			toast.error('Impossible de changer la connexion par défaut', { description: errorMessage(error) });
		} finally {
			busyId = null;
		}
	}

	async function testConnection(connection: GeminiConnection) {
		busyId = connection.uuid;
		try {
			const result = await post(`/integrations/google-gemini/connections/${connection.uuid}/test`, {});
			toast.success('Connexion Gemini réussie', { description: `${result.models_available ?? 0} modèles disponibles.` });
		} catch (error) {
			toast.error('Échec de la connexion', { description: errorMessage(error) });
		} finally {
			busyId = null;
		}
	}

	async function removeConnection(connection: GeminiConnection) {
		if (!confirm(`Supprimer la connexion « ${connection.name} » ?`)) return;
		busyId = connection.uuid;
		try {
			await del(`/integrations/google-gemini/connections/${connection.uuid}`);
			toast.success('Connexion supprimée');
			await loadConnections();
		} catch (error) {
			toast.error('Suppression impossible', { description: errorMessage(error) });
		} finally {
			busyId = null;
		}
	}
</script>

<div class="flex flex-col gap-5">
	<Card.Root class="gap-4">
		<Card.Header class="flex flex-row items-start gap-3 p-4 pb-0">
			<div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
				<KeyRound class="size-5" />
			</div>
			<div class="min-w-0 flex-1">
				<Card.Title class="text-base">Connexions Google Gemini</Card.Title>
				<Card.Description class="mt-1">Gérez plusieurs clés API, chacune avec son propre nom. La connexion par défaut est utilisée par l'assistant IA.</Card.Description>
			</div>
		</Card.Header>
		<Card.Content class="space-y-3 p-4">
			{#if loading}
				<div class="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"><LoaderCircle class="size-4 animate-spin" /> Chargement des connexions…</div>
			{:else if connections.length === 0}
				<div class="rounded-lg border border-dashed p-6 text-center">
					<KeyRound class="mx-auto size-6 text-muted-foreground" />
					<p class="mt-2 text-sm font-medium">Aucune connexion configurée</p>
					<p class="mt-1 text-xs text-muted-foreground">Ajoutez une clé API pour activer Gemini dans Tabler.</p>
				</div>
			{:else}
				{#each connections as connection (connection.uuid)}
					<div class="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center">
						<div class="flex min-w-0 flex-1 items-center gap-3">
							<div class="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted"><KeyRound class="size-4 text-muted-foreground" /></div>
							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-center gap-2">
									<p class="truncate text-sm font-medium">{connection.name}</p>
									{#if connection.is_default}<span class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary"><Star class="size-3" /> Par défaut</span>{/if}
								</div>
								<p class="mt-0.5 truncate text-xs text-muted-foreground">{connection.model} · Clé chiffrée</p>
							</div>
						</div>
						<div class="flex flex-wrap items-center gap-1">
							<Button size="sm" variant="ghost" class="h-8" disabled={busyId !== null} onclick={() => void testConnection(connection)}>
								{#if busyId === connection.uuid}<LoaderCircle class="mr-1.5 size-3.5 animate-spin" />{:else}<Zap class="mr-1.5 size-3.5" />{/if}Tester
							</Button>
							{#if !connection.is_default}
								<Button size="sm" variant="outline" class="h-8" disabled={busyId !== null} onclick={() => void makeDefault(connection)}><Check class="mr-1.5 size-3.5" />Définir par défaut</Button>
							{/if}
							<Button size="icon" variant="ghost" class="size-8 text-muted-foreground hover:text-destructive" disabled={busyId !== null} aria-label={`Supprimer ${connection.name}`} onclick={() => void removeConnection(connection)}><Trash2 class="size-4" /></Button>
						</div>
					</div>
				{/each}
			{/if}
		</Card.Content>
	</Card.Root>

	<Card.Root class="gap-4">
		<Card.Header class="flex flex-row items-center gap-3 p-4 pb-0">
			<div class="flex size-9 items-center justify-center rounded-lg bg-muted"><Plus class="size-4" /></div>
			<div><Card.Title class="text-base">Ajouter une connexion</Card.Title><Card.Description class="mt-1">La clé est vérifiée auprès de Google avant son enregistrement.</Card.Description></div>
		</Card.Header>
		<Card.Content class="space-y-4 p-4">
			<Field.Field>
				<Field.Label for="gemini-connection-name">Nom de la connexion</Field.Label>
				<Input id="gemini-connection-name" bind:value={name} placeholder="Ex. Gemini Production" maxlength={100} />
			</Field.Field>
			<Field.Field>
				<Field.Label for="gemini-connection-key">Clé API Gemini</Field.Label>
				<Input id="gemini-connection-key" type="password" bind:value={apiKey} placeholder="AIza…" autocomplete="new-password" />
				<Field.Description>La clé est chiffrée côté serveur et ne sera plus affichée après l'enregistrement.</Field.Description>
			</Field.Field>
			<div class="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
				<ShieldCheck class="mt-0.5 size-4 shrink-0" />
				Les clés sont stockées chiffrées dans la base de l'entreprise. Seule la connexion par défaut alimente actuellement le sélecteur de modèles et les générations de l'assistant.
			</div>
			<div class="flex justify-end">
				<Button disabled={saving || !name.trim() || !apiKey.trim()} onclick={() => void addConnection()}>
					{#if saving}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<Plus class="mr-2 size-4" />{/if}
					Ajouter la connexion
				</Button>
			</div>
		</Card.Content>
	</Card.Root>
</div>
