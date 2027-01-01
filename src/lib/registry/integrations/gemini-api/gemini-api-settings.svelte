<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Eye, EyeOff, KeyRound, LoaderCircle, Save, ShieldCheck, Sparkles, Zap } from '@lucide/svelte';
	import { get, post, put } from '#lib/api.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	type GeminiConfig = {
		api_key_configured?: boolean;
		masked_api_key?: string | null;
		model?: string | null;
	};

	const models = [
		{ value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', description: 'Rapide et polyvalent, idéal pour la plupart des usages.' },
		{ value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', description: 'Modèle avancé pour les tâches complexes.' },
		{ value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', description: 'Modèle Flash de génération précédente.' }
	];

	let apiKey = $state('');
	let configured = $state(false);
	let maskedApiKey = $state('');
	let model = $state('gemini-2.5-flash');
	let showApiKey = $state(false);
	let loading = $state(true);
	let saving = $state(false);
	let testing = $state(false);
	let hasChanges = $derived(apiKey.trim().length > 0 || model !== initialModel);
	let initialModel = 'gemini-2.5-flash';

	function errorMessage(error: any) {
		return error?.response?.data?.error ?? error?.response?.data?.message ?? 'Une erreur est survenue.';
	}

	async function loadConfiguration() {
		loading = true;
		try {
			const config = await get('/integrations/gemini-api') as GeminiConfig;
			configured = Boolean(config?.api_key_configured);
			maskedApiKey = config?.masked_api_key ?? '';
			model = config?.model ?? 'gemini-2.5-flash';
			initialModel = model;
		} catch (error) {
			toast.error('Impossible de charger la configuration', { description: errorMessage(error) });
		} finally {
			loading = false;
		}
	}

	onMount(loadConfiguration);

	async function saveConfiguration() {
		if (!apiKey.trim() && !configured) {
			toast.error('Veuillez saisir une clé API Gemini.');
			return;
		}
		saving = true;
		try {
			await put('/integrations/gemini-api', {
				...(apiKey.trim() ? { api_key: apiKey.trim() } : {}),
				model
			});
			if (apiKey.trim()) {
				configured = true;
				maskedApiKey = apiKey.trim().slice(0, 4) + '••••••••' + apiKey.trim().slice(-4);
				apiKey = '';
			}
			initialModel = model;
			toast.success('Configuration Gemini enregistrée');
		} catch (error) {
			toast.error('Enregistrement impossible', { description: errorMessage(error) });
		} finally {
			saving = false;
		}
	}

	async function testConnection() {
		testing = true;
		try {
			await post('/integrations/gemini-api/test', {});
			toast.success('Connexion à Gemini réussie');
		} catch (error) {
			toast.error('Échec de la connexion', { description: errorMessage(error) });
		} finally {
			testing = false;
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
				<Card.Title class="text-base">Clé API Google Gemini</Card.Title>
				<Card.Description class="mt-1">
					Ajoutez une clé API pour autoriser Tabler à utiliser les modèles Gemini.
				</Card.Description>
			</div>
			{#if configured}
				<div class="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
					<ShieldCheck class="size-3.5" /> Configurée
				</div>
			{:else}
				<div class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">Non configurée</div>
			{/if}
		</Card.Header>
		<Card.Content class="space-y-4 p-4">
			{#if loading}
				<div class="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
					<LoaderCircle class="size-4 animate-spin" /> Chargement de la configuration…
				</div>
			{:else}
				<Field.Field>
					<Field.Label for="gemini-api-key">Clé API</Field.Label>
					<div class="relative">
						<Input
							id="gemini-api-key"
							type={showApiKey ? 'text' : 'password'}
							bind:value={apiKey}
							placeholder={configured ? (maskedApiKey || 'Clé API enregistrée') : 'AIza…'}
							autocomplete="new-password"
						/>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							class="absolute top-0 right-0"
							aria-label={showApiKey ? 'Masquer la clé' : 'Afficher la clé'}
							onclick={() => (showApiKey = !showApiKey)}
						>
							{#if showApiKey}<EyeOff class="size-4" />{:else}<Eye class="size-4" />{/if}
						</Button>
					</div>
					<p class="text-xs text-muted-foreground">
						{configured ? 'Une clé est déjà enregistrée. Laissez ce champ vide pour la conserver.' : 'Votre clé sera enregistrée de manière sécurisée côté serveur.'}
					</p>
				</Field.Field>
				<div class="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
					<ShieldCheck class="mt-0.5 size-4 shrink-0" />
					La clé API ne doit jamais être exposée dans le navigateur ni intégrée aux requêtes directes depuis le front.
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	<Card.Root class="gap-4">
		<Card.Header class="flex flex-row items-start gap-3 p-4 pb-0">
			<div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
				<Sparkles class="size-5" />
			</div>
			<div>
				<Card.Title class="text-base">Modèle par défaut</Card.Title>
				<Card.Description class="mt-1">Choisissez le modèle utilisé par les fonctionnalités connectées à Gemini.</Card.Description>
			</div>
		</Card.Header>
		<Card.Content class="space-y-3 p-4">
			{#each models as item (item.value)}
				<button
					type="button"
					class="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 {model === item.value ? 'border-primary bg-primary/5' : ''}"
					onclick={() => (model = item.value)}
				>
					<div class="mt-0.5 flex size-4 items-center justify-center rounded-full border {model === item.value ? 'border-primary' : 'border-muted-foreground/50'}">
						{#if model === item.value}<div class="size-2 rounded-full bg-primary"></div>{/if}
					</div>
					<div class="min-w-0 flex-1">
						<p class="text-sm font-medium">{item.label}</p>
						<p class="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
					</div>
					{#if item.value === 'gemini-2.5-flash'}<Zap class="size-4 text-muted-foreground" />{/if}
				</button>
			{/each}
		</Card.Content>
	</Card.Root>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="text-xs text-muted-foreground">La configuration sera disponible pour les fonctionnalités Tabler compatibles.</p>
		<div class="flex items-center gap-2">
			<Button variant="outline" disabled={!configured || testing || loading} onclick={testConnection}>
				{#if testing}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<Zap class="mr-2 size-4" />{/if}
				Tester la connexion
			</Button>
			<Button disabled={loading || saving || (!hasChanges && !apiKey.trim())} onclick={saveConfiguration}>
				{#if saving}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<Save class="mr-2 size-4" />{/if}
				Enregistrer
			</Button>
		</div>
	</div>
</div>
