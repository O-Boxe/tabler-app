<script lang="ts">
	import { onMount } from 'svelte';
	import { get as getStore } from 'svelte/store';
	import { goto } from '$app/navigation';
	import { localizeHref, path } from '#lib/path.js';
	import { Bot, Plus, MessageSquare, Trash2, Send, Sparkles, LoaderCircle, Settings2, AlertCircle, PanelLeftClose, PanelLeftOpen } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as ScrollArea from '#lib/components/ui/scroll-area/index.js';
	import { integrations } from '#lib/registry/integrations/integrations-registry';
	import { geminiConfig, type GeminiConfig } from '#lib/registry/integrations/gemini-api/gemini-api-state';
	import { get, post } from '#lib/api.js';
	import MarkdownContent from '#lib/components/markdown-content.svelte';

	type GeminiModel = { name: string; display_name?: string | null; description?: string | null; input_token_limit?: number | null; output_token_limit?: number | null };
	type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; createdAt: number };
	type ChatConversation = { id: string; title: string; updatedAt: number; messages: ChatMessage[] };
	const STORAGE_KEY = 'tabler-ai-conversations-v1';
	let conversations = $state<ChatConversation[]>([]);
	let activeConversationId = $state<string | null>(null);
	let prompt = $state('');
	let sending = $state(false);
	let checkingIntegration = $state(true);
	let integrationEnabled = $state(false);
	let integrationError = $state('');
	let availableModels = $state<GeminiModel[]>([]);
	let selectedModel = $state('');
	let loadingModels = $state(false);
	let sidebarOpen = $state(true);
	let activeConversation = $derived(conversations.find((item) => item.id === activeConversationId) ?? null);
	let activeMessages = $derived(activeConversation?.messages ?? []);
	let canSend = $derived(integrationEnabled && !sending && prompt.trim().length > 0);

	function createId() {
		return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
	}
	function persist() {
		if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
	}
	function createConversation() {
		const conversation: ChatConversation = { id: createId(), title: 'Nouvelle conversation', updatedAt: Date.now(), messages: [] };
		conversations = [conversation, ...conversations];
		activeConversationId = conversation.id;
		persist();
	}
	function selectConversation(id: string) { activeConversationId = id; }
	function deleteConversation(id: string) {
		conversations = conversations.filter((item) => item.id !== id);
		if (activeConversationId === id) activeConversationId = conversations[0]?.id ?? null;
		persist();
	}
	function updateConversation(id: string, updater: (conversation: ChatConversation) => ChatConversation) {
		conversations = conversations.map((item) => item.id === id ? updater(item) : item);
		persist();
	}
	async function checkIntegration() {
		checkingIntegration = true;
		integrationError = '';
		try {
			const integration = integrations.get('gemini-api');
			if (!integration) {
				integrationEnabled = false;
				integrationError = 'L’intégration Google Gemini n’est pas enregistrée dans le registre.';
				return;
			}
			await integration.onLoad();
			const config = getStore(geminiConfig) as GeminiConfig | null;
			integrationEnabled = Boolean(config?.api_key_configured);
			if (!integrationEnabled) {
				integrationError = 'Aucune clé API Gemini n’est configurée.';
			} else {
				loadingModels = true;
				availableModels = await get('/integrations/gemini-api/models') as GeminiModel[];
				selectedModel = availableModels.some((model) => model.name === config?.model)
					? (config?.model ?? '')
					: (availableModels[0]?.name ?? '');
				if (!selectedModel) integrationError = 'Aucun modèle compatible n’est disponible pour cette clé API.';
			}
		} catch (error: any) {
			integrationEnabled = false;
			integrationError = error?.response?.data?.error ?? error?.response?.data?.message ?? 'Impossible de vérifier la configuration Gemini.';
		} finally { checkingIntegration = false; loadingModels = false; }
	}
	async function sendMessage() {
		const text = prompt.trim();
		if (!text || !integrationEnabled || sending) return;
		if (!activeConversation) createConversation();
		const conversationId = activeConversationId ?? conversations[0]?.id;
		if (!conversationId) return;
		const userMessage: ChatMessage = { id: createId(), role: 'user', content: text, createdAt: Date.now() };
		const assistantMessage: ChatMessage = { id: createId(), role: 'assistant', content: '', createdAt: Date.now() };
		prompt = '';
		sending = true;
		updateConversation(conversationId, (conversation) => ({
			...conversation,
			title: conversation.messages.length === 0 ? text.slice(0, 48) + (text.length > 48 ? '…' : '') : conversation.title,
			updatedAt: Date.now(),
			messages: [...conversation.messages, userMessage, assistantMessage]
		}));
		try {
			const conversation = conversations.find((item) => item.id === conversationId);
			const contents = (conversation?.messages ?? [])
				.filter((message) => message.content.trim().length > 0 && message.id !== assistantMessage.id)
				.map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] }));
			const response = await post('/integrations/gemini-api/generate', { contents, model: selectedModel });
			const answer = response?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? '').join('') ?? '';
			if (!answer) throw new Error('Gemini n’a retourné aucune réponse.');
			updateConversation(conversationId, (current) => ({
				...current, updatedAt: Date.now(),
				messages: current.messages.map((message) => message.id === assistantMessage.id ? { ...message, content: answer } : message)
			}));
		} catch (error: any) {
			const message = error?.response?.data?.error ?? error?.response?.data?.message ?? error?.message ?? 'Une erreur est survenue pendant la génération.';
			updateConversation(conversationId, (current) => ({
				...current, updatedAt: Date.now(),
				messages: current.messages.map((item) => item.id === assistantMessage.id ? { ...item, content: `Impossible de générer une réponse : ${message}` } : item)
			}));
			toast.error('La réponse IA a échoué', { description: message });
		} finally { sending = false; }
	}
	function handleComposerKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(); }
	}
	onMount(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) conversations = parsed; }
		} catch { localStorage.removeItem(STORAGE_KEY); }
		activeConversationId = conversations[0]?.id ?? null;
		void checkIntegration();
	});
</script>

<svelte:head>
	<title>Assistant IA | Tabler</title>
	<meta name="description" content="Assistant IA intégré à votre espace Tabler." />
</svelte:head>

<div class="flex h-full min-h-0 overflow-hidden bg-background">
	{#if sidebarOpen}
		<aside class="flex w-64 shrink-0 flex-col border-r bg-muted/20">
			<div class="flex h-14 items-center justify-between border-b px-3">
				<div class="flex items-center gap-2 text-sm font-semibold"><Sparkles class="size-4 text-primary" /> Assistant IA</div>
				<Button variant="ghost" size="icon-sm" class="size-8" aria-label="Masquer l’historique" onclick={() => sidebarOpen = false}><PanelLeftClose class="size-4" /></Button>
			</div>
			<div class="p-3"><Button class="w-full justify-start gap-2" variant="outline" onclick={createConversation}><Plus class="size-4" /> Nouvelle conversation</Button></div>
			<ScrollArea.Root class="min-h-0 flex-1 px-2">
				<div class="space-y-1 pb-3">
					{#if conversations.length === 0}
						<p class="px-2 py-6 text-center text-xs text-muted-foreground">Vos conversations apparaîtront ici.</p>
					{:else}
						{#each conversations as conversation (conversation.id)}
							<div class="group flex items-center gap-1">
								<button class="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-muted {activeConversationId === conversation.id ? 'bg-muted font-medium' : ''}" onclick={() => selectConversation(conversation.id)}>
									<MessageSquare class="size-4 shrink-0 text-muted-foreground" /><span class="truncate">{conversation.title}</span>
								</button>
								<Button variant="ghost" size="icon-sm" class="size-7 shrink-0 opacity-0 group-hover:opacity-100" aria-label="Supprimer la conversation" onclick={() => deleteConversation(conversation.id)}><Trash2 class="size-3.5" /></Button>
							</div>
						{/each}
					{/if}
				</div>
			</ScrollArea.Root>
			<div class="border-t p-3"><a href={localizeHref(`${path.home}/integrations`)} class="flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"><Settings2 class="size-3.5" /> Gérer les intégrations IA</a></div>
		</aside>
	{/if}

	<main class="flex min-w-0 flex-1 flex-col">
		<header class="flex h-14 shrink-0 items-center justify-between border-b px-4">
			<div class="flex items-center gap-2">
				{#if !sidebarOpen}<Button variant="ghost" size="icon-sm" class="size-8" aria-label="Afficher l’historique" onclick={() => sidebarOpen = true}><PanelLeftOpen class="size-4" /></Button>{/if}
				<div class="flex items-center gap-2"><div class="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Bot class="size-4" /></div><div><p class="text-sm font-semibold leading-tight">Assistant IA</p><p class="text-xs text-muted-foreground">Votre assistant dans Tabler</p></div></div>
			</div>
			<div class="flex items-center gap-3">
				{#if integrationEnabled && availableModels.length > 0}
					<label class="flex items-center gap-2 text-xs text-muted-foreground">
						<span class="hidden sm:inline">Modèle</span>
						<select bind:value={selectedModel} disabled={loadingModels || sending} aria-label="Choisir le modèle IA" class="h-9 max-w-52 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50">
							{#each availableModels as model (model.name)}
								<option value={model.name}>{model.display_name || model.name}</option>
							{/each}
						</select>
					</label>
				{/if}
				{#if checkingIntegration}
					<span class="flex items-center gap-1.5 text-xs text-muted-foreground"><LoaderCircle class="size-3.5 animate-spin" /> Vérification…</span>
				{:else if integrationEnabled}
					<span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"><span class="size-1.5 rounded-full bg-emerald-500"></span> Gemini</span>
				{:else}
					<span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"><span class="size-1.5 rounded-full bg-muted-foreground"></span> IA désactivée</span>
				{/if}
			</div>
		</header>

		{#if checkingIntegration}
			<div class="flex flex-1 items-center justify-center"><div class="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle class="size-4 animate-spin" /> Vérification des intégrations IA…</div></div>
		{:else if !integrationEnabled}
			<div class="flex flex-1 items-center justify-center overflow-y-auto p-6">
				<div class="flex w-full max-w-md flex-col items-center text-center">
					<div class="mb-5 flex size-16 items-center justify-center rounded-2xl bg-muted"><Bot class="size-8 text-muted-foreground" /></div>
					<h1 class="text-xl font-semibold tracking-tight">Assistant IA désactivé</h1>
					<p class="mt-2 text-sm leading-relaxed text-muted-foreground">Pour utiliser le chat, vous devez activer et configurer au moins une intégration IA. Rendez-vous dans les intégrations pour ajouter votre clé API Google Gemini.</p>
					{#if integrationError}<p class="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><AlertCircle class="size-3.5" /> {integrationError}</p>{/if}
					<Button class="mt-6 gap-2" onclick={() => goto(localizeHref(`${path.home}/integrations`))}><Settings2 class="size-4" /> Configurer une intégration IA</Button>
				</div>
			</div>
		{:else if !activeConversation}
			<div class="flex min-h-0 flex-1 flex-col items-center justify-center px-5 pb-8">
				<div class="mb-5 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Sparkles class="size-7" /></div>
				<h1 class="text-2xl font-semibold tracking-tight">Que souhaitez-vous faire ?</h1>
				<p class="mt-2 text-sm text-muted-foreground">Posez une question ou demandez de l’aide sur votre activité.</p>
				<div class="mt-8 w-full max-w-2xl"><div class="rounded-2xl border bg-card p-2 shadow-sm">
					<Textarea bind:value={prompt} onkeydown={handleComposerKeydown} placeholder="Écrivez votre message…" class="max-h-48 min-h-24 resize-none border-0 shadow-none focus-visible:ring-0" />
					<div class="flex items-center justify-between px-2 pb-1"><span class="text-xs text-muted-foreground">Entrée pour envoyer · Maj + Entrée pour un saut de ligne</span><Button size="icon" class="size-9 rounded-xl" disabled={!canSend} onclick={sendMessage} aria-label="Envoyer"><Send class="size-4" /></Button></div>
				</div></div>
			</div>
		{:else}
			<ScrollArea.Root class="min-h-0 flex-1">
				<div class="mx-auto flex w-full max-w-3xl flex-col gap-7 px-5 py-8">
					{#each activeMessages as message (message.id)}
						<div class="flex gap-3 {message.role === 'user' ? 'justify-end' : 'justify-start'}">
							{#if message.role === 'assistant'}<div class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Sparkles class="size-4" /></div>{/if}
							<div class="max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 {message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted/60'}">
								{#if !message.content && sending && message.role === 'assistant'}<span class="flex items-center gap-2 text-muted-foreground"><LoaderCircle class="size-4 animate-spin" /> Réflexion en cours…</span>{:else if message.role === 'assistant'}<MarkdownContent content={message.content} />{:else}<div class="whitespace-pre-wrap break-words">{message.content}</div>{/if}
							</div>
							{#if message.role === 'user'}<div class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><MessageSquare class="size-4" /></div>{/if}
						</div>
					{/each}
				</div>
			</ScrollArea.Root>
			<div class="shrink-0 px-4 pb-5 pt-2"><div class="mx-auto w-full max-w-3xl rounded-2xl border bg-card p-2 shadow-sm">
				<Textarea bind:value={prompt} onkeydown={handleComposerKeydown} placeholder="Envoyer un message…" class="max-h-48 min-h-16 resize-none border-0 shadow-none focus-visible:ring-0" />
				<div class="flex items-center justify-between px-2 pb-1"><span class="text-xs text-muted-foreground">L’IA peut faire des erreurs. Vérifiez les informations importantes.</span><Button size="icon" class="size-9 rounded-xl" disabled={!canSend} onclick={sendMessage} aria-label="Envoyer">{#if sending}<LoaderCircle class="size-4 animate-spin" />{:else}<Send class="size-4" />{/if}</Button></div>
			</div></div>
		{/if}
	</main>
</div>
