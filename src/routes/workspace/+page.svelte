<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { localizeHref, path } from '#lib/path.js';
	import { Bot, Plus, MessageSquare, Trash2, Send, Sparkles, LoaderCircle, Settings2, AlertCircle, PanelLeftClose, PanelLeftOpen, RotateCcw, ChevronDown } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Message from '#lib/components/ui/message/index.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as ScrollArea from '#lib/components/ui/scroll-area/index.js';
	import * as MessageScroller from '#lib/components/ui/message-scroller/index.js';
	import { api, get, post, patch, del } from '#lib/api.js';
	import MarkdownContent from '#lib/components/markdown-content.svelte';
	import AiReasoning from '#lib/components/ai/reasoning.svelte';
	import AiToolCall from '#lib/components/ai/tool-call.svelte';
	import AiContextUsage from '#lib/components/ai/context-usage.svelte';
	import AiTerminalOutput from '#lib/components/ai/terminal-output.svelte';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import type { CustomTable } from '#lib/registry/custom-tables/custom-table-type';
	import CustomTableInformationDialog from '#lib/registry/custom-tables/components/custom-table-information-dialog.svelte';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';

	type ProviderModel = { id: string; name?: string | null; description?: string | null; capabilities?: string[]; input_token_limit?: number | null; output_token_limit?: number | null };
	type ToolCall = { name: string; arguments: any; result?: any; status: string; error?: string | null };
	type ToolDefinition = { name: string; description: string; parameters: any };
	type GenerationInfo = { uuid?: string; provider_id?: string; model_id?: string; model?: string; usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number } | null; duration_ms?: number; finish_reason?: string | null };
	type GenerationRecord = { uuid: string; status: string; input_tokens?: number | null; output_tokens?: number | null; total_tokens?: number | null; created_at?: string; model_id?: string };
	type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; reasoning?: string; phase?: string; toolCalls?: ToolCall[]; generation?: GenerationInfo; createdAt: number; status?: string; providerId?: string | null; modelId?: string | null; parentId?: string | null; sequence?: number };
	type ChatConversation = { id: string; title: string; updatedAt: number; providerId: string | null; modelId: string | null; systemInstruction?: string | null; generationConfig?: Record<string, any>; messages: ChatMessage[] };
	let conversations = $state<ChatConversation[]>([]);
	let activeConversationId = $state<string | null>(null);
	let prompt = $state('');
	let sending = $state(false);
	let generatingConversationId = $state<string | null>(null);
	let checkingIntegration = $state(true);
	let integrationEnabled = $state(false);
	let integrationError = $state('');
	let providers = $state<string[]>([]);
	let toolsCatalog = $state<ToolDefinition[]>([]);
	let selectedProvider = $state('');
	let availableModels = $state<ProviderModel[]>([]);
	let selectedModel = $state('');
	let loadingModels = $state(false);
	let loadingConversations = $state(false);
	let loadingMessages = $state(false);
	let generationHistory = $state<GenerationRecord[]>([]);
	let loadingGenerationHistory = $state(false);
	let pendingApproval = $state<any | null>(null);
	let citationTable = $state<CustomTable | null>(null);
	let citationRecordId = $state<string | number | null>(null);
	let tableCitationDialogOpen = $state(false);
	let recordCitationDialogOpen = $state(false);
	let citationRequestSequence = 0;
	let resolvingApproval = $state(false);
	let messageScrollerContainer: HTMLDivElement | null = $state(null);
	let sidebarOpen = $state(true);
	let settingsOpen = $state(false);
	let savingSettings = $state(false);
	let systemInstruction = $state('');
	let generationConfig = $state<Record<string, any>>({ temperature: 0.7, topP: 0.95, topK: 40, maxOutputTokens: 8192, toolsEnabled: true, thinkingConfig: { includeThoughts: true } });
	let activeConversation = $derived(conversations.find((item) => item.id === activeConversationId) ?? null);
	let activeMessages = $derived(activeConversation?.messages ?? []);
	let latestGeneration = $derived(generationHistory[0] ?? null);
	let cumulativeInputTokens = $derived(generationHistory.reduce((sum, item) => sum + (item.input_tokens ?? 0), 0));
	let cumulativeOutputTokens = $derived(generationHistory.reduce((sum, item) => sum + (item.output_tokens ?? 0), 0));
	let canSend = $derived(integrationEnabled && !sending && !loadingConversations && prompt.trim().length > 0);

	function scrollConversationToBottom(): void {
		const container = messageScrollerContainer;
		const viewport = container?.querySelector<HTMLElement>('[data-slot="message-scroller-viewport"]');
		if (!viewport) return;

		const scroll = () => {
			viewport.scrollTop = viewport.scrollHeight;
		};
		scroll();
		requestAnimationFrame(() => {
			scroll();
			requestAnimationFrame(() => {
				scroll();
				requestAnimationFrame(scroll);
			});
		});
	}

	function contentParts(content: any): any[] {
		return Array.isArray(content) ? content : Array.isArray(content?.parts) ? content.parts : [];
	}
	function messageText(content: any): string {
		if (typeof content === 'string') return content;
		if (!content || typeof content !== 'object') return '';
		if (typeof content.error === 'string') return `Impossible de générer une réponse : ${content.error}`;
		if (typeof content.text === 'string') return content.text;
		return contentParts(content).filter((part: any) => !part?.thought).map((part: any) => typeof part === 'string' ? part : part?.text ?? '').join('');
	}
	function messageReasoning(content: any): string {
		return contentParts(content).filter((part: any) => part?.thought === true).map((part: any) => part?.text ?? '').join('');
	}
	function prettyJson(value: any): string {
		try { return JSON.stringify(value ?? {}, null, 2); } catch { return String(value); }
	}
	function mapToolCall(item: any): ToolCall {
		return { name: item?.name ?? 'tool', arguments: item?.arguments ?? {}, result: item?.result, status: item?.status ?? 'completed', error: item?.error ?? null };
	}
	function applyStreamEvent(conversationId: string, messageId: string, event: any) {
		if (event.type === 'tool_approval_required') {
			if (activeConversationId === conversationId) pendingApproval = event.approval;
		} else if (event.type === 'status') {
			updateConversation(conversationId, (item) => ({ ...item, messages: item.messages.map((message) => message.id === messageId ? { ...message, phase: event.phase } : message) }));
		} else if (event.type === 'delta' || event.type === 'thought_delta') {
			updateConversation(conversationId, (item) => ({ ...item, messages: item.messages.map((message) => message.id === messageId
				? event.type === 'thought_delta' ? { ...message, reasoning: (message.reasoning ?? '') + (event.text ?? '') } : { ...message, content: message.content + (event.text ?? '') }
				: message) }));
		} else if (event.type === 'tool_call') {
			updateConversation(conversationId, (item) => ({ ...item, messages: item.messages.map((message) => message.id === messageId ? { ...message, toolCalls: [...(message.toolCalls ?? []), mapToolCall(event)] } : message) }));
		} else if (event.type === 'tool_result') {
			updateConversation(conversationId, (item) => ({ ...item, messages: item.messages.map((message) => {
				if (message.id !== messageId) return message;
				const calls = [...(message.toolCalls ?? [])];
				const runningIndex = calls.findIndex((call) => call.name === event.name && call.status === 'running');
				if (runningIndex >= 0) calls[runningIndex] = mapToolCall(event);
				else calls.push(mapToolCall(event));
				return { ...message, toolCalls: calls };
			}) }));
		}
	}
	async function consumeAiStream(response: any, onEvent: (event: any) => void) {
		const reader = response.data.getReader();
		const decoder = new TextDecoder();
		let buffer = '';
		let completed = false;
		const processLine = (line: string) => {
			if (!line.startsWith('data:')) return;
			let event: any;
			try { event = JSON.parse(line.slice(5).trim()); } catch { return; }
			if (event.type === 'error') throw new Error(event.message || 'La génération a échoué.');
			if (event.type === 'done') completed = true;
			onEvent(event);
		};
		while (true) {
			const { value, done } = await reader.read();
			if (done) break;
			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split('\n');
			buffer = lines.pop() ?? '';
			for (const line of lines) processLine(line);
		}
		buffer += decoder.decode();
		if (buffer.trim()) processLine(buffer);
		if (!completed) throw new Error('Le flux de génération a été interrompu.');
	}
	function mapConversation(item: any): ChatConversation {
		return { id: item.uuid, title: item.title || 'Nouvelle discussion', updatedAt: item.updated_at ? new Date(item.updated_at).getTime() : Date.now(), providerId: item.provider_id ?? null, modelId: item.model_id ?? null, systemInstruction: typeof item.system_instruction === 'string' ? item.system_instruction : item.system_instruction?.parts?.map((part: any) => part.text ?? '').join('') ?? '', generationConfig: item.generation_config ?? {}, messages: [] };
	}
	function mapMessage(item: any): ChatMessage {
		return { id: item.uuid, role: item.role === 'assistant' ? 'assistant' : 'user', content: messageText(item.content), reasoning: item.metadata?.reasoning ?? messageReasoning(item.content), toolCalls: (item.metadata?.tool_calls ?? []).map(mapToolCall), generation: item.metadata?.generation ?? undefined, createdAt: item.created_at ? new Date(item.created_at).getTime() : Date.now(), status: item.status, providerId: item.provider_id, modelId: item.model_id, parentId: item.parent_message_uuid ?? null, sequence: item.sequence };
	}
	function updateConversation(id: string, updater: (conversation: ChatConversation) => ChatConversation) {
		conversations = conversations.map((item) => item.id === id ? updater(item) : item);
	}
	async function loadConversations(preferredId?: string | null) {
		loadingConversations = true;
		try {
			const rows = await get('/ai/conversations') as any[];
			conversations = rows.map(mapConversation);
			const nextId = preferredId && conversations.some((item) => item.id === preferredId) ? preferredId : conversations[0]?.id ?? null;
			activeConversationId = nextId;
			if (nextId) {
				const selected = conversations.find((item) => item.id === nextId);
				if (selected?.providerId) {
					selectedProvider = selected.providerId;
					await loadModels(selected.providerId, selected.modelId);
				}
				systemInstruction = selected?.systemInstruction ?? '';
				generationConfig = { temperature: 0.7, topP: 0.95, topK: 40, maxOutputTokens: 8192, toolsEnabled: true, ...(selected?.generationConfig ?? {}) };
				await loadMessages(nextId);
				await loadToolApprovals(nextId);
			}
		} catch (error: any) {
			toast.error('Impossible de charger les discussions', { description: error?.response?.data?.message ?? error?.message });
		} finally { loadingConversations = false; }
	}
	async function loadToolApprovals(id: string) {
		try {
			const approvals = await get(`/ai/conversations/${id}/approvals`) as any[];
			if (activeConversationId === id) pendingApproval = approvals[0] ?? null;
		} catch { if (activeConversationId === id) pendingApproval = null; }
	}
	async function resolveToolApproval(approved: boolean) {
		if (!pendingApproval || !activeConversationId || resolvingApproval) return;
		const approval = pendingApproval;
		resolvingApproval = true;
		try {
			await post(`/ai/conversations/${approval.conversation_uuid}/approvals/${approval.uuid}`, { approved });
			pendingApproval = null;
			toast.info(approved ? 'Action autorisée.' : 'Action refusée.');
		} catch (error: any) {
			toast.error('Impossible de traiter cette autorisation', { description: error?.response?.data?.message ?? error?.message });
		} finally { resolvingApproval = false; }
	}

	async function loadGenerations(id: string) {
		loadingGenerationHistory = true;
		try {
			generationHistory = await get(`/ai/conversations/${id}/generations?limit=100`) as GenerationRecord[];
		} catch (error: any) {
			generationHistory = [];
			toast.error('Impossible de charger l’historique des générations', { description: error?.response?.data?.message ?? error?.message });
		} finally { loadingGenerationHistory = false; }
	}
	async function loadMessages(id: string) {
		loadingMessages = true;
		try {
			const [rows] = await Promise.all([
				get(`/ai/conversations/${id}/messages?limit=100`) as Promise<any[]>,
				loadGenerations(id)
			]);
			updateConversation(id, (conversation) => ({ ...conversation, messages: rows.map(mapMessage) }));
		} catch (error: any) {
			toast.error('Impossible de charger les messages', { description: error?.response?.data?.message ?? error?.message });
		} finally { loadingMessages = false; }
	}
	async function loadModels(providerId: string, preferredModel?: string | null) {
		if (!providerId) { availableModels = []; selectedModel = ''; return; }
		loadingModels = true;
		integrationError = '';
		try {
			availableModels = await get(`/ai/providers/${encodeURIComponent(providerId)}/models`) as ProviderModel[];
			selectedModel = preferredModel && availableModels.some((model) => model.id === preferredModel)
				? preferredModel : availableModels[0]?.id ?? '';
		} catch (error: any) {
			availableModels = [];
			selectedModel = '';
			integrationError = error?.response?.data?.message ?? error?.message ?? 'Impossible de charger les modèles.';
		} finally { loadingModels = false; }
	}
	async function checkIntegration() {
		checkingIntegration = true;
		integrationError = '';
		try {
			providers = await get('/ai/providers') as string[];
			try { toolsCatalog = await get('/ai/tools') as ToolDefinition[]; }
			catch { toolsCatalog = []; }
			integrationEnabled = providers.length > 0;
			if (!integrationEnabled) {
				integrationError = 'Aucun fournisseur IA n’est configuré.';
				return;
			}
			selectedProvider = providers[0];
			await loadModels(selectedProvider);
		} catch (error: any) {
			integrationEnabled = false;
			integrationError = error?.response?.data?.message ?? error?.response?.data?.error ?? 'Impossible de charger les fournisseurs IA.';
		} finally { checkingIntegration = false; }
	}
	async function createConversation() {
		if (!selectedProvider || !selectedModel) {
			toast.error('Sélectionnez un fournisseur et un modèle IA.');
			return;
		}
		try {
			const row = await post('/ai/conversations', { title: 'Nouvelle discussion', provider_id: selectedProvider, model_id: selectedModel, system_instruction: systemInstruction.trim() ? { parts: [{ text: systemInstruction }] } : null, generation_config: generationConfig });
			const conversation = mapConversation(row);
			conversations = [conversation, ...conversations];
			activeConversationId = conversation.id;
			prompt = '';
		} catch (error: any) {
			toast.error('Impossible de créer la discussion', { description: error?.response?.data?.message ?? error?.message });
		}
	}
	async function selectConversation(id: string) {
		activeConversationId = id;
		pendingApproval = null;
		const conversation = conversations.find((item) => item.id === id);
		if (conversation?.providerId && conversation?.modelId) {
			selectedProvider = conversation.providerId;
			await loadModels(selectedProvider, conversation.modelId);
		}
		systemInstruction = conversation?.systemInstruction ?? '';
		generationConfig = { temperature: 0.7, topP: 0.95, topK: 40, maxOutputTokens: 8192, toolsEnabled: true, ...(conversation?.generationConfig ?? {}) };
		await loadMessages(id);
		await loadToolApprovals(id);
	}
	async function deleteConversation(id: string) {
		try {
			await del(`/ai/conversations/${id}`);
			conversations = conversations.filter((item) => item.id !== id);
			if (activeConversationId === id) {
				activeConversationId = conversations[0]?.id ?? null;
				if (activeConversationId) await selectConversation(activeConversationId);
			}
		} catch (error: any) {
			toast.error('Impossible de supprimer la discussion', { description: error?.response?.data?.message ?? error?.message });
		}
	}
	async function changeProvider(providerId: string) {
		selectedProvider = providerId;
		await loadModels(providerId);
		if (activeConversation && selectedModel) {
			try {
				await patch(`/ai/conversations/${activeConversation.id}`, { provider_id: providerId, model_id: selectedModel });
				updateConversation(activeConversation.id, (item) => ({ ...item, providerId, modelId: selectedModel }));
			} catch (error: any) { toast.error('Impossible de modifier le modèle de la discussion', { description: error?.message }); }
		}
	}
	async function changeModel(modelId: string) {
		selectedModel = modelId;
		if (!activeConversation) return;
		try {
			await patch(`/ai/conversations/${activeConversation.id}`, { provider_id: selectedProvider, model_id: modelId });
			updateConversation(activeConversation.id, (item) => ({ ...item, providerId: selectedProvider, modelId }));
		} catch (error: any) { toast.error('Impossible d’enregistrer le modèle', { description: error?.message }); }
	}
	async function persistConversationSettings(conversationId: string) {
		await patch(`/ai/conversations/${conversationId}`, {
			system_instruction: systemInstruction.trim() ? { parts: [{ text: systemInstruction }] } : null,
			generation_config: generationConfig
		});
		updateConversation(conversationId, (item) => ({ ...item, systemInstruction, generationConfig: { ...generationConfig } }));
	}
	async function saveConversationSettings() {
		if (!activeConversation || savingSettings || sending) return;
		savingSettings = true;
		try {
			await persistConversationSettings(activeConversation.id);
			toast.success('Paramètres de génération enregistrés.');
		} catch (error: any) {
			toast.error('Impossible d’enregistrer les paramètres', { description: error?.response?.data?.message ?? error?.message });
		} finally { savingSettings = false; }
	}
	function updateGenerationConfig(key: string, value: any) {
		generationConfig = { ...generationConfig, [key]: value };
	}
	function toggleThoughts(enabled: boolean) {
		const thinkingConfig = { ...(generationConfig.thinkingConfig ?? {}), includeThoughts: enabled };
		if (!enabled) delete thinkingConfig.thinkingBudget;
		generationConfig = { ...generationConfig, thinkingConfig };
	}
	async function cancelGeneration() {
		if (!generatingConversationId || !sending) return;
		try { await post(`/ai/conversations/${generatingConversationId}/cancel`, {}); await loadMessages(generatingConversationId); toast.info('Annulation demandée.'); }
		catch (error: any) { toast.error('Impossible d’annuler la génération', { description: error?.response?.data?.message ?? error?.message }); }
	}
	async function regenerateMessage(message: ChatMessage) {
		if (!activeConversation || sending || !message.parentId) return;
		const conversationId = activeConversation.id;
		try { await persistConversationSettings(conversationId); }
		catch (error: any) { toast.error('Impossible d’enregistrer les paramètres', { description: error?.response?.data?.message ?? error?.message }); return; }
		const parent = activeMessages.find((item) => item.id === message.parentId);
		if (!parent) { toast.error('Message utilisateur d’origine introuvable.'); return; }
		sending = true;
		generatingConversationId = conversationId;
		const temporaryId = `regenerate-${Date.now()}`;
		updateConversation(conversationId, (item) => ({ ...item, messages: [...item.messages, { id: temporaryId, role: 'assistant', content: '', createdAt: Date.now(), status: 'pending', parentId: parent.id }] }));
		try {
			const response = await api.post(`/ai/conversations/${conversationId}/messages/${message.id}/regenerate/stream`, { role: 'user', content: parent.content, provider_id: message.providerId ?? selectedProvider, model_id: message.modelId ?? selectedModel }, { adapter: 'fetch', responseType: 'stream' });
			await consumeAiStream(response, (event) => applyStreamEvent(conversationId, temporaryId, event));
			await loadMessages(conversationId);
		} catch (error: any) { await loadMessages(conversationId); toast.error('La régénération a échoué', { description: error?.response?.data?.message ?? error?.message }); }
		finally { sending = false; generatingConversationId = null; }
	}
	async function sendMessage() {
		const text = prompt.trim();
		if (!text || !canSend) return;
		let conversation = activeConversation;
		if (!conversation) {
			if (!selectedProvider || !selectedModel) return;
			try {
				const row = await post('/ai/conversations', { title: text.slice(0, 48) || 'Nouvelle discussion', provider_id: selectedProvider, model_id: selectedModel, system_instruction: systemInstruction || null, generation_config: generationConfig });
				conversation = mapConversation(row);
				conversations = [conversation, ...conversations];
				activeConversationId = conversation.id;
			} catch (error: any) {
				toast.error('Impossible de créer la discussion', { description: error?.message });
				return;
			}
		}
		const conversationId = conversation.id;
		try { await persistConversationSettings(conversationId); }
		catch (error: any) { toast.error('Impossible d’enregistrer les paramètres', { description: error?.response?.data?.message ?? error?.message }); return; }
		const providerId = conversation.providerId ?? selectedProvider;
		const modelId = conversation.modelId ?? selectedModel;
		if (!providerId || !modelId) { toast.error('Sélectionnez un modèle IA.'); return; }
		prompt = '';
		sending = true;
		generatingConversationId = conversationId;
		const temporaryId = `pending-${Date.now()}`;
		const temporaryUserId = `pending-user-${Date.now()}`;
		updateConversation(conversationId, (item) => ({ ...item, title: item.messages.length === 0 ? text.slice(0, 48) + (text.length > 48 ? '…' : '') : item.title, messages: [...item.messages, { id: temporaryUserId, role: 'user', content: text, createdAt: Date.now(), status: 'completed' }, { id: temporaryId, role: 'assistant', content: '', createdAt: Date.now(), status: 'pending' }] }));
		try {
			const response = await api.post(`/ai/conversations/${conversationId}/messages/stream`, { role: 'user', content: text, provider_id: providerId, model_id: modelId }, { adapter: 'fetch', responseType: 'stream' });
			await consumeAiStream(response, (event) => applyStreamEvent(conversationId, temporaryId, event));
			await loadMessages(conversationId);
			const current = conversations.find((item) => item.id === conversationId);
			if (current?.title === 'Nouvelle discussion') {
				await patch(`/ai/conversations/${conversationId}`, { title: text.slice(0, 48) + (text.length > 48 ? '…' : '') });
				updateConversation(conversationId, (item) => ({ ...item, title: text.slice(0, 48) + (text.length > 48 ? '…' : '') }));
			}
		} catch (error: any) {
			await loadMessages(conversationId);
			const message = error?.response?.data?.message ?? error?.response?.data?.error ?? error?.message ?? 'Une erreur est survenue pendant la génération.';
			toast.error('La réponse IA a échoué', { description: message });
		} finally { sending = false; generatingConversationId = null; }
	}
	async function loadCitationTable(tableUuid: string): Promise<CustomTable> {
		const cached = customTables.get(tableUuid);
		if (cached?.custom_fields) return cached;

		const tables = await get('/custom-tables?include=fields');
		if (!Array.isArray(tables)) throw new Error('Impossible de charger les tables.');
		const table = tables.find((item: any) => item?.uuid === tableUuid && Array.isArray(item.custom_fields));
		if (!table) throw new Error('Cette table est introuvable ou inaccessible.');
		customTables.register(table);
		return table as CustomTable;
	}

	async function openTable(tableUuid: string): Promise<void> {
		const requestId = ++citationRequestSequence;
		tableCitationDialogOpen = false;
		recordCitationDialogOpen = false;
		try {
			const table = await loadCitationTable(tableUuid);
			if (requestId !== citationRequestSequence) return;
			citationTable = table;
			citationRecordId = null;
			tableCitationDialogOpen = true;
		} catch (error: any) {
			if (requestId === citationRequestSequence) toast.error('Impossible d’ouvrir la table', { description: error?.message ?? 'Une erreur est survenue.' });
		}
	}

	async function openRecord(tableUuid: string, recordId: string): Promise<void> {
		const requestId = ++citationRequestSequence;
		tableCitationDialogOpen = false;
		recordCitationDialogOpen = false;
		try {
			const table = await loadCitationTable(tableUuid);
			if (requestId !== citationRequestSequence) return;
			citationTable = table;
			citationRecordId = recordId;
			recordCitationDialogOpen = true;
		} catch (error: any) {
			if (requestId === citationRequestSequence) toast.error('Impossible d’ouvrir l’enregistrement', { description: error?.message ?? 'Une erreur est survenue.' });
		}
	}

	function handleComposerKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(); }
	}
	onMount(() => {
		void (async () => {
			await checkIntegration();
			await loadConversations();
		})();
	});
</script>

<svelte:head>
	<title>Assistant IA | Tabler</title>
	<meta name="description" content="Assistant IA intégré à votre espace Tabler." />
</svelte:head>

{#if citationTable}
	<CustomTableInformationDialog bind:open={tableCitationDialogOpen} table={citationTable} />
	<CustomTableRecordDetailDialog bind:open={recordCitationDialogOpen} table={citationTable} recordId={citationRecordId} />
{/if}

<AlertDialog.Root open={pendingApproval !== null}>
	<AlertDialog.Content class="max-w-lg">
		<AlertDialog.Header>
			<AlertDialog.Title>Autorisation requise</AlertDialog.Title>
			<AlertDialog.Description>{pendingApproval?.description ?? 'L’assistant souhaite effectuer une action qui modifie vos données.'}. Vérifiez les détails avant de continuer.{#if pendingApproval?.tool_name === 'delete_record'} Cette suppression sera définitive.{/if}</AlertDialog.Description>
		</AlertDialog.Header>
		{#if pendingApproval}
			<div class="space-y-2 rounded-md border bg-muted/30 p-3 text-xs">
				<div class="flex justify-between gap-3"><span class="text-muted-foreground">Action</span><span class="font-mono font-medium">{pendingApproval.tool_name}</span></div>
				<div class="space-y-1"><p class="text-muted-foreground">Paramètres exacts transmis à Tabler</p><pre class="max-h-56 overflow-auto whitespace-pre-wrap break-all rounded bg-background p-2 font-mono text-[11px]">{prettyJson(pendingApproval.arguments)}</pre></div>
				<p class="text-muted-foreground">Cette autorisation ne vaut que pour cette exécution précise et expire automatiquement après cinq minutes.</p>
			</div>
		{/if}
		<AlertDialog.Footer>
			<Button variant="outline" disabled={resolvingApproval} onclick={() => void resolveToolApproval(false)}>Refuser</Button>
			<Button variant={pendingApproval?.tool_name === 'delete_record' ? 'destructive' : 'default'} disabled={resolvingApproval} onclick={() => void resolveToolApproval(true)}>{#if resolvingApproval}<LoaderCircle class="mr-2 size-4 animate-spin" />{/if}Autoriser l’action</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<div class="flex h-full min-h-0 overflow-hidden bg-background">
	{#if sidebarOpen}
		<aside class="flex w-64 shrink-0 flex-col border-r bg-muted/20">
			<div class="flex h-14 items-center justify-between border-b px-3">
				<div class="flex items-center gap-2 text-sm font-semibold"><Sparkles class="size-4 text-primary" /> Assistant IA</div>
				<Button variant="ghost" size="icon-sm" class="size-8" aria-label="Masquer l’historique" onclick={() => sidebarOpen = false}><PanelLeftClose class="size-4" /></Button>
			</div>
			<div class="p-3"><Button class="w-full justify-start gap-2" variant="outline" onclick={() => void createConversation()}><Plus class="size-4" /> Nouvelle conversation</Button></div>
			<ScrollArea.Root class="min-h-0 flex-1 px-2">
				<div class="space-y-1 pb-3">
					{#if loadingConversations}
						<p class="flex items-center justify-center gap-2 px-2 py-6 text-xs text-muted-foreground"><LoaderCircle class="size-3.5 animate-spin" /> Chargement des discussions…</p>
					{:else if conversations.length === 0}
						<p class="px-2 py-6 text-center text-xs text-muted-foreground">Vos conversations apparaîtront ici.</p>
					{:else}
						{#each conversations as conversation (conversation.id)}
							<div class="group flex items-center gap-1">
								<button class="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-muted {activeConversationId === conversation.id ? 'bg-muted font-medium' : ''}" onclick={() => void selectConversation(conversation.id)}>
									<MessageSquare class="size-4 shrink-0 text-muted-foreground" /><span class="truncate">{conversation.title}</span>
								</button>
								<Button variant="ghost" size="icon-sm" class="size-7 shrink-0 opacity-0 group-hover:opacity-100" aria-label="Supprimer la conversation" onclick={() => void deleteConversation(conversation.id)}><Trash2 class="size-3.5" /></Button>
							</div>
						{/each}
					{/if}
				</div>
			</ScrollArea.Root>
			<div class="border-t p-3"><a href={localizeHref(`${path.home}/integrations`)} class="flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"><Settings2 class="size-3.5" /> Gérer les intégrations IA</a></div>
		</aside>
	{/if}

	<main class="relative flex min-w-0 flex-1 flex-col">
		<header class="flex h-14 shrink-0 items-center justify-between border-b px-4">
			<div class="flex items-center gap-2">
				{#if !sidebarOpen}<Button variant="ghost" size="icon-sm" class="size-8" aria-label="Afficher l’historique" onclick={() => sidebarOpen = true}><PanelLeftOpen class="size-4" /></Button>{/if}
				<div class="flex items-center gap-2"><div class="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Bot class="size-4" /></div><div><p class="text-sm font-semibold leading-tight">Assistant IA</p><p class="text-xs text-muted-foreground">Votre assistant dans Tabler</p></div></div>
			</div>
			<div class="flex items-center gap-3">
				{#if activeConversation && integrationEnabled}
					<AiContextUsage
						inputTokens={latestGeneration?.input_tokens ?? 0}
						outputTokens={latestGeneration?.output_tokens ?? 0}
						limit={availableModels.find((model) => model.id === (latestGeneration?.model_id ?? activeConversation.modelId ?? selectedModel))?.input_token_limit ?? 0}
						cumulativeInputTokens={cumulativeInputTokens}
						cumulativeOutputTokens={cumulativeOutputTokens}
						generationCount={generationHistory.length}
						loading={loadingGenerationHistory}
					/>
				{/if}
				{#if integrationEnabled}
					<Button variant="ghost" size="icon-sm" class="size-8" aria-label="Paramètres de génération" title="Paramètres de génération" onclick={() => settingsOpen = !settingsOpen}><Settings2 class="size-4" /></Button>
				{/if}
				{#if checkingIntegration}
					<span class="flex items-center gap-1.5 text-xs text-muted-foreground"><LoaderCircle class="size-3.5 animate-spin" /> Vérification…</span>
				{:else if integrationEnabled}
					<span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"><span class="size-1.5 rounded-full bg-emerald-500"></span> IA connectée</span>
				{:else}
					<span class="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"><span class="size-1.5 rounded-full bg-muted-foreground"></span> IA désactivée</span>
				{/if}
			</div>

		</header>

		{#if settingsOpen && integrationEnabled}
			<section class="shrink-0 border-b bg-muted/20 px-4 py-4">
				<div class="mx-auto grid w-full max-w-5xl gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
					<div class="space-y-2">
						<div><h2 class="text-sm font-semibold">Instructions système</h2><p class="text-xs text-muted-foreground">Définissez le rôle, le ton et les règles permanentes de cet assistant.</p></div>
						<textarea bind:value={systemInstruction} rows="4" placeholder="Tu es l’assistant de mon entreprise. Réponds en français…" class="w-full resize-y rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"></textarea>
						{#if activeConversation}<p class="text-[11px] text-muted-foreground">Ces instructions sont enregistrées pour cette conversation.</p>{:else}<p class="text-[11px] text-muted-foreground">Elles seront appliquées à la prochaine conversation.</p>{/if}
					</div>
					<div class="space-y-3">
						<div><h2 class="text-sm font-semibold">Paramètres de génération</h2><p class="text-xs text-muted-foreground">Les paramètres non pris en charge peuvent être ignorés ou refusés par le modèle.</p></div>
						<div class="grid grid-cols-2 gap-3">
							<label class="space-y-1.5 text-xs"><span class="text-muted-foreground">Température</span><div class="flex items-center gap-2"><Input type="number" min="0" max="2" step="0.1" value={generationConfig.temperature ?? 0.7} oninput={(event) => updateGenerationConfig('temperature', Number(event.currentTarget.value))} class="h-8" /><span class="w-8 shrink-0 text-right tabular-nums text-muted-foreground">{generationConfig.temperature ?? 0.7}</span></div></label>
							<label class="space-y-1.5 text-xs"><span class="text-muted-foreground">Top P</span><div class="flex items-center gap-2"><Input type="number" min="0" max="1" step="0.05" value={generationConfig.topP ?? 0.95} oninput={(event) => updateGenerationConfig('topP', Number(event.currentTarget.value))} class="h-8" /><span class="w-8 shrink-0 text-right tabular-nums text-muted-foreground">{generationConfig.topP ?? 0.95}</span></div></label>
							<label class="space-y-1.5 text-xs"><span class="text-muted-foreground">Top K</span><Input type="number" min="1" max="100" value={generationConfig.topK ?? 40} oninput={(event) => updateGenerationConfig('topK', Number(event.currentTarget.value))} class="h-8" /></label>
							<label class="space-y-1.5 text-xs"><span class="text-muted-foreground">Tokens de sortie max.</span><Input type="number" min="1" max="65536" value={generationConfig.maxOutputTokens ?? 8192} oninput={(event) => updateGenerationConfig('maxOutputTokens', Number(event.currentTarget.value))} class="h-8" /></label>
						</div>
						<div class="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-md border bg-background px-3 py-3">
							<label class="flex cursor-pointer items-center gap-2 text-xs"><Checkbox checked={generationConfig.toolsEnabled !== false} onCheckedChange={(checked) => updateGenerationConfig('toolsEnabled', checked === true)} /> Autoriser les tools Tabler</label>
							<label class="flex cursor-pointer items-center gap-2 text-xs"><Checkbox checked={generationConfig.thinkingConfig?.includeThoughts === true} onCheckedChange={(checked) => toggleThoughts(checked === true)} /> Afficher le raisonnement (si disponible)</label>
							{#if generationConfig.thinkingConfig?.includeThoughts === true}
								<label class="flex items-center gap-2 text-xs text-muted-foreground">Budget réflexion <Input type="number" min="-1" max="32768" value={generationConfig.thinkingConfig?.thinkingBudget ?? -1} oninput={(event) => generationConfig = { ...generationConfig, thinkingConfig: { ...generationConfig.thinkingConfig, thinkingBudget: Number(event.currentTarget.value) } } } class="h-8 w-24" /></label>
							{/if}
						</div>
						<details class="rounded-md border bg-background px-3 py-2 text-xs">
							<summary class="cursor-pointer font-medium">Tools disponibles ({toolsCatalog.length})</summary>
							<div class="mt-2 max-h-44 space-y-2 overflow-y-auto">
								{#each toolsCatalog as tool}
									<div class="border-t pt-2 first:border-0 first:pt-0"><p class="font-mono font-medium">{tool.name}</p><p class="mt-0.5 text-muted-foreground">{tool.description}</p><details class="mt-1"><summary class="cursor-pointer text-[10px] text-muted-foreground">Schéma des paramètres</summary><pre class="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-all rounded bg-muted/70 p-2 font-mono text-[10px]">{prettyJson(tool.parameters)}</pre></details></div>
								{/each}
							</div>
						</details>
						<div class="flex items-center justify-between gap-3">
							<div class="min-w-0 space-y-1 text-[11px] text-muted-foreground">
								{#if integrationError}<p class="text-destructive">{integrationError}</p>{/if}
								{#if selectedModel}
									<p>{availableModels.find((model) => model.id === selectedModel)?.description ?? selectedModel}</p>
									<p>Contexte : {availableModels.find((model) => model.id === selectedModel)?.input_token_limit?.toLocaleString('fr-FR') ?? '—'} tokens · Sortie max. : {availableModels.find((model) => model.id === selectedModel)?.output_token_limit?.toLocaleString('fr-FR') ?? '—'} tokens</p>
								{:else}<p>Aucun modèle sélectionné</p>{/if}
								{#if integrationError}<button class="text-primary underline underline-offset-2" onclick={() => void loadModels(selectedProvider, selectedModel)}>Réessayer le chargement des modèles</button>{/if}
							</div>
							{#if activeConversation}
								<Button size="sm" class="shrink-0" disabled={savingSettings || sending} onclick={() => void saveConversationSettings()}>{#if savingSettings}<LoaderCircle class="mr-2 size-3.5 animate-spin" />{/if}Enregistrer</Button>
							{:else}<span class="shrink-0 text-[11px] text-muted-foreground">Pour la prochaine conversation</span>{/if}
						</div>
					</div>
				</div>
			</section>
		{/if}

		{#if checkingIntegration}
			<div class="flex flex-1 items-center justify-center"><div class="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle class="size-4 animate-spin" /> Vérification des intégrations IA…</div></div>
		{:else if !integrationEnabled}
			<div class="flex flex-1 items-center justify-center overflow-y-auto p-6">
				<div class="flex w-full max-w-md flex-col items-center text-center">
					<div class="mb-5 flex size-16 items-center justify-center rounded-2xl bg-muted"><Bot class="size-8 text-muted-foreground" /></div>
					<h1 class="text-xl font-semibold tracking-tight">Assistant IA désactivé</h1>
					<p class="mt-2 text-sm leading-relaxed text-muted-foreground">Pour utiliser le chat, configurez au moins un fournisseur IA dans les intégrations.</p>
					{#if integrationError}<p class="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><AlertCircle class="size-3.5" /> {integrationError}</p>{/if}
					<Button class="mt-6 gap-2" onclick={() => goto(localizeHref(`${path.home}/integrations`))}><Settings2 class="size-4" /> Configurer une intégration IA</Button>
				</div>
			</div>
		{:else if !activeConversation}
			<div class="flex min-h-0 flex-1 flex-col items-center justify-center px-5 pb-8">
				<div class="mb-5 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Sparkles class="size-7" /></div>
				<h1 class="text-2xl font-semibold tracking-tight">Que souhaitez-vous faire ?</h1>
				<p class="mt-2 text-sm text-muted-foreground">Posez une question ou demandez de l’aide sur votre activité.</p>
				<div class="mt-8 w-full max-w-2xl"><InputGroup.Root class="min-h-28 rounded-2xl bg-card shadow-sm">
					<InputGroup.Textarea bind:value={prompt} onkeydown={handleComposerKeydown} placeholder="Écrivez votre message…" rows={2} class="max-h-48 min-h-20 px-3 pt-3" />
					<InputGroup.Addon align="block-end" class="pb-2">
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<InputGroup.Button {...props} size="sm" variant="outline" disabled={sending || providers.length === 0} aria-label="Fournisseur : {selectedProvider}">
										{selectedProvider || 'Fournisseur'} <ChevronDown class="size-3.5 text-muted-foreground" />
									</InputGroup.Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="w-48">
								<DropdownMenu.Label>Fournisseur IA</DropdownMenu.Label>
								<DropdownMenu.RadioGroup value={selectedProvider}>
									{#each providers as provider (provider)}
										<DropdownMenu.RadioItem value={provider} closeOnSelect onclick={() => void changeProvider(provider)}>{provider}</DropdownMenu.RadioItem>
									{/each}
								</DropdownMenu.RadioGroup>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<InputGroup.Button {...props} size="sm" variant="outline" disabled={sending || loadingModels || availableModels.length === 0} aria-label="Modèle : {availableModels.find((model) => model.id === selectedModel)?.name ?? selectedModel}">
										{availableModels.find((model) => model.id === selectedModel)?.name ?? (loadingModels ? 'Chargement…' : 'Modèle')} <ChevronDown class="size-3.5 text-muted-foreground" />
									</InputGroup.Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="max-h-80 w-64">
								<DropdownMenu.Label>Modèles disponibles</DropdownMenu.Label>
								<DropdownMenu.RadioGroup value={selectedModel}>
									{#each availableModels as model (model.id)}
										<DropdownMenu.RadioItem value={model.id} closeOnSelect onclick={() => void changeModel(model.id)}>
											<div class="flex min-w-0 flex-col"><span class="truncate">{model.name || model.id}</span>{#if model.description}<span class="max-w-52 truncate text-[10px] text-muted-foreground">{model.description}</span>{/if}</div>
										</DropdownMenu.RadioItem>
									{/each}
								</DropdownMenu.RadioGroup>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<InputGroup.Button {...props} size="sm" variant="outline" disabled={sending} aria-label="Budget de réflexion">
										Réflexion {generationConfig.thinkingConfig?.thinkingBudget === 0 ? 'Désactivée' : generationConfig.thinkingConfig?.thinkingBudget > 0 ? Math.round(generationConfig.thinkingConfig.thinkingBudget / 1000) + 'k' : 'Auto'}
										<ChevronDown class="size-3.5 text-muted-foreground" />
									</InputGroup.Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="w-48">
								<DropdownMenu.Label>Réflexion du modèle</DropdownMenu.Label>
								<DropdownMenu.RadioGroup value={String(generationConfig.thinkingConfig?.thinkingBudget ?? -1)}>
									<DropdownMenu.RadioItem value="-1" closeOnSelect onclick={() => generationConfig = { ...generationConfig, thinkingConfig: { ...generationConfig.thinkingConfig, includeThoughts: true, thinkingBudget: -1 } }}>Automatique</DropdownMenu.RadioItem>
									<DropdownMenu.RadioItem value="0" closeOnSelect onclick={() => generationConfig = { ...generationConfig, thinkingConfig: { ...generationConfig.thinkingConfig, includeThoughts: false, thinkingBudget: 0 } }}>Désactivée</DropdownMenu.RadioItem>
									<DropdownMenu.RadioItem value="1024" closeOnSelect onclick={() => generationConfig = { ...generationConfig, thinkingConfig: { ...generationConfig.thinkingConfig, includeThoughts: true, thinkingBudget: 1024 } }}>Faible · 1k tokens</DropdownMenu.RadioItem>
									<DropdownMenu.RadioItem value="8192" closeOnSelect onclick={() => generationConfig = { ...generationConfig, thinkingConfig: { ...generationConfig.thinkingConfig, includeThoughts: true, thinkingBudget: 8192 } }}>Élevée · 8k tokens</DropdownMenu.RadioItem>
								</DropdownMenu.RadioGroup>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
						<div class="ml-auto flex items-center gap-2">
							{#if sending}<InputGroup.Button size="sm" variant="outline" onclick={() => void cancelGeneration()} aria-label="Arrêter la génération">Arrêter</InputGroup.Button>{/if}
							<InputGroup.Button size="icon-sm" variant="default" disabled={!canSend} onclick={() => void sendMessage()} aria-label="Envoyer le message"><Send class="size-4" /></InputGroup.Button>
						</div>
					</InputGroup.Addon>
				</InputGroup.Root></div>
			</div>
		{:else}
			<MessageScroller.Provider>
				<div class="flex min-h-0 flex-1 flex-col" bind:this={messageScrollerContainer}>
				<MessageScroller.Root class="min-h-0 flex-1">
					<MessageScroller.Viewport>
						<MessageScroller.Content class="mx-auto w-full max-w-3xl gap-6 px-5 py-8">
					{#if loadingMessages}<div class="flex items-center justify-center gap-2 text-xs text-muted-foreground"><LoaderCircle class="size-3.5 animate-spin" /> Chargement des messages…</div>{/if}
						
						{#each activeMessages as message (message.id)}
							<MessageScroller.Item messageId={message.id} scrollAnchor={message.role === 'user'}>
							<Message.Root align={message.role === 'user' ? 'end' : 'start'} class="items-end">
								{#if message.role === 'assistant'}
									<Message.Avatar class="mb-1 size-8 rounded-lg bg-primary/10 text-primary"><Sparkles class="size-4" /></Message.Avatar>
								{/if}
								<Message.Content class="min-w-0">
									<Bubble.Root variant={message.role === 'user' ? 'default' : 'muted'} align={message.role === 'user' ? 'end' : 'start'} class="max-w-[min(85%,48rem)]">
										<Bubble.Content class="px-4 py-3">
											{#if message.role === 'assistant'}
												{#if message.reasoning || (message.status === 'pending' && message.phase === 'thinking')}
													<AiReasoning text={message.reasoning ?? ''} running={message.status === 'pending' && message.phase === 'thinking'} />
												{:else if message.status === 'pending'}
													<div class="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><LoaderCircle class="size-3.5 animate-spin" /> {#if message.toolCalls?.some((call) => call.status === 'running')}Exécution d’un outil…{:else if message.phase === 'continuing'}Le modèle poursuit après les outils…{:else}Préparation de la génération…{/if}</div>
												{/if}
												{#if message.toolCalls?.length}
													<div class="mb-3 space-y-2">
														{#each message.toolCalls as call}
															{#if call.name.toLowerCase().includes('terminal') || call.name.toLowerCase().includes('command')}
																<AiTerminalOutput command={call.name} output={typeof call.result === 'string' ? call.result : prettyJson(call.result)} status={call.status} error={call.error ?? ''} />
															{:else}
																<AiToolCall name={call.name} arguments={call.arguments} result={call.result} error={call.error} status={call.status} />
															{/if}
														{/each}
													</div>
												{/if}
												{#if message.content}<MarkdownContent content={message.content} {openTable} {openRecord} />{/if}
											{:else}<div class="whitespace-pre-wrap break-words">{message.content}</div>{/if}
										</Bubble.Content>
									</Bubble.Root>
									{#if message.generation}
										<Message.Footer class="mt-1 flex flex-wrap gap-2 text-[10px]">
											{#if message.generation.provider_id}<span>{message.generation.provider_id}</span>{/if}
											{#if message.generation.model}<span>{message.generation.model}</span>{:else if message.modelId}<span>{message.modelId}</span>{/if}
											{#if message.generation.duration_ms != null}<span>{(message.generation.duration_ms / 1000).toFixed(1)} s</span>{/if}
											{#if message.generation.usage?.input_tokens != null}<span>{message.generation.usage.input_tokens.toLocaleString('fr-FR')} tokens entrée</span>{/if}
											{#if message.generation.usage?.output_tokens != null}<span>{message.generation.usage.output_tokens.toLocaleString('fr-FR')} tokens sortie</span>{/if}
											{#if message.generation.usage?.total_tokens != null}<span>{message.generation.usage.total_tokens.toLocaleString('fr-FR')} tokens total</span>{/if}
											{#if message.generation.finish_reason}<span>Fin : {message.generation.finish_reason}</span>{/if}
										</Message.Footer>
									{/if}
									{#if message.role === 'assistant' && (message.status === 'completed' || message.status === 'failed') && message.parentId}
										<Message.Footer class="mt-1">
											<Button variant="ghost" size="sm" class="h-7 gap-1.5 px-2 text-xs text-muted-foreground" disabled={sending} aria-label="Régénérer la réponse" onclick={() => void regenerateMessage(message)}>
												<RotateCcw class="size-3.5" /> {message.status === 'failed' ? 'Réessayer' : 'Régénérer'}
											</Button>
										</Message.Footer>
									{/if}
								</Message.Content>
								{#if message.role === 'user'}<Message.Avatar class="mb-1 size-8"><MessageSquare class="size-4" /></Message.Avatar>{/if}
							</Message.Root>
							</MessageScroller.Item>
						{/each}
						</MessageScroller.Content>
					</MessageScroller.Viewport>
					<MessageScroller.Button aria-label="Revenir en bas de la conversation" title="Revenir en bas" onclick={scrollConversationToBottom} />
				</MessageScroller.Root>
				</div>
			</MessageScroller.Provider>
			<div class="shrink-0 px-4 pb-5 pt-2"><div class="mx-auto w-full max-w-3xl"><InputGroup.Root class="min-h-28 rounded-2xl bg-card shadow-sm">
					<InputGroup.Textarea bind:value={prompt} onkeydown={handleComposerKeydown} placeholder="Écrivez votre message…" rows={2} class="max-h-48 min-h-20 px-3 pt-3" />
					<InputGroup.Addon align="block-end" class="pb-2">
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<InputGroup.Button {...props} size="sm" variant="outline" disabled={sending || providers.length === 0} aria-label="Fournisseur : {selectedProvider}">
										{selectedProvider || 'Fournisseur'} <ChevronDown class="size-3.5 text-muted-foreground" />
									</InputGroup.Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="w-48">
								<DropdownMenu.Label>Fournisseur IA</DropdownMenu.Label>
								<DropdownMenu.RadioGroup value={selectedProvider}>
									{#each providers as provider (provider)}
										<DropdownMenu.RadioItem value={provider} closeOnSelect onclick={() => void changeProvider(provider)}>{provider}</DropdownMenu.RadioItem>
									{/each}
								</DropdownMenu.RadioGroup>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<InputGroup.Button {...props} size="sm" variant="outline" disabled={sending || loadingModels || availableModels.length === 0} aria-label="Modèle : {availableModels.find((model) => model.id === selectedModel)?.name ?? selectedModel}">
										{availableModels.find((model) => model.id === selectedModel)?.name ?? (loadingModels ? 'Chargement…' : 'Modèle')} <ChevronDown class="size-3.5 text-muted-foreground" />
									</InputGroup.Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="max-h-80 w-64">
								<DropdownMenu.Label>Modèles disponibles</DropdownMenu.Label>
								<DropdownMenu.RadioGroup value={selectedModel}>
									{#each availableModels as model (model.id)}
										<DropdownMenu.RadioItem value={model.id} closeOnSelect onclick={() => void changeModel(model.id)}>
											<div class="flex min-w-0 flex-col"><span class="truncate">{model.name || model.id}</span>{#if model.description}<span class="max-w-52 truncate text-[10px] text-muted-foreground">{model.description}</span>{/if}</div>
										</DropdownMenu.RadioItem>
									{/each}
								</DropdownMenu.RadioGroup>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
						<div class="ml-auto flex items-center gap-2">
							{#if sending}<InputGroup.Button size="sm" variant="outline" onclick={() => void cancelGeneration()} aria-label="Arrêter la génération">Arrêter</InputGroup.Button>{/if}
							<InputGroup.Button size="icon-sm" variant="default" disabled={!canSend} onclick={() => void sendMessage()} aria-label="Envoyer le message"><Send class="size-4" /></InputGroup.Button>
						</div>
					</InputGroup.Addon>
				</InputGroup.Root><p class="mt-2 px-2 text-center text-[11px] text-muted-foreground">L’IA peut faire des erreurs. Vérifiez les informations importantes.</p></div></div>
		{/if}
	</main>
</div>
