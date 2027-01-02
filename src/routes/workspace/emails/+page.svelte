<script lang="ts">
	import { onMount } from 'svelte';
	import { api, get, post, put } from '#lib/api';
	import { uploadFile, type UploadedFile } from '#lib/services/files';
	import * as HoverCard from '#lib/components/ui/hover-card';
	import * as Select from '#lib/components/ui/select';
	import { loadIntegration } from '#lib/registry/integrations/integrations-registry';
	import { mailAccounts } from '#lib/registry/mail/mail-accounts-registry';
	import { goto } from '$app/navigation';
	import { Button } from '#lib/components/ui/button';
	import {
		ArrowLeft, Check, CircleAlert, File as FileIcon,
		Inbox, LoaderCircle, Mail, MailOpen, Paperclip, PenLine, RefreshCw,
		Reply, Search, Send, Star, Trash2, X
	} from '@lucide/svelte';

	interface MailAccount {
		uuid: string; provider_id: string; name: string; email: string; status: string;
		last_error: string | null; last_synced_at: string | null; updated_at: string;
	}
	interface MailFolder {
		id: string; name: string; kind: string | null; unread_count: number | null;
	}
	interface MailAddress { name: string | null; email: string; }
	interface MailSummary {
		id: string; thread_id: string | null; folder_id: string | null; subject: string | null;
		from: MailAddress | null; to: MailAddress[]; received_at: string | null;
		snippet: string | null; is_read: boolean; is_starred: boolean; has_attachments: boolean;
	}
	interface MailAttachment {
		id: string; filename: string; content_type: string | null; size: number | null;
		is_inline: boolean; content_id: string | null;
	}
	interface MailMessage extends MailSummary {
		cc: MailAddress[]; bcc: MailAddress[]; reply_to: MailAddress[];
		body_text: string | null; body_html: string | null; headers: unknown;
		attachments: MailAttachment[];
	}
	interface MessagePage { items: MailSummary[]; next_page_token: string | null; total_estimate: number | null; }
	interface DraftRow { uuid: string; account_uuid: string; payload: { to: MailAddress[]; cc: MailAddress[]; bcc: MailAddress[]; subject: string; body_text: string | null; body_html: string | null; reply_to_message_id: string | null; thread_id: string | null; attachments: { file_uuid: string | null; filename: string; content_type: string | null; content_base64: string }[] }; updated_at: string; }

	let accounts = $state<MailAccount[]>([]);
	let selectedAccountId = $state('');
	let folders = $state<MailFolder[]>([]);
	let selectedFolderId = $state('INBOX');
	let messages = $state<MailSummary[]>([]);
	let nextPageToken = $state<string | null>(null);
	let loadingMore = $state(false);
	let selectedMessage = $state<MailMessage | null>(null);
	let threadMessages = $state<MailMessage[]>([]);
	let search = $state('');
	let loadingAccounts = $state(true);
	let loadingMessages = $state(false);
	let syncing = $state(false);
	let syncProgress = $state<{ status: string; processed_count: number; metadata_processed_count: number; content_processed_count: number; page_count: number; estimated_total: number | null; current_phase: string; last_started_at: string | null; last_ping_at: string | null; last_error: string | null } | null>(null);
	let sending = $state(false);
	let error = $state('');
	let notice = $state('');
	let showComposer = $state(false);
	let composeTo = $state('');
	let composeSubject = $state('');
	let composeBody = $state('');
	let composeFiles = $state<File[]>([]);
	let composeAttachments = $state<{ file_uuid: string | null; filename: string; content_type: string | null; content_base64: string }[]>([]);
	let drafts = $state<DraftRow[]>([]);
	let currentDraftId = $state<string | null>(null);
	let draftSaving = $state(false);
	let draftSavedAt = $state<string | null>(null);
	let draftSaveTimer: ReturnType<typeof setTimeout> | undefined;
	let replyMessageId = $state<string | null>(null);
	let replyThreadId = $state<string | null>(null);
	let fileInput: HTMLInputElement;

	const selectedAccount = $derived(accounts.find((account) => account.uuid === selectedAccountId) ?? null);
	const nativeSearchProvider = $derived(['gmail', 'outlook', 'microsoft', 'microsoft_graph', 'office365'].includes((selectedAccount?.provider_id ?? '').toLowerCase()));
	const unreadCount = $derived(messages.filter((message) => !message.is_read).length);

	function formatDuration(seconds: number) {
		if (!Number.isFinite(seconds) || seconds < 0) return 'Calcul en cours…';
		const value = Math.ceil(seconds);
		if (value < 60) return `${value} s`;
		const minutes = Math.floor(value / 60);
		const remaining = value % 60;
		return remaining ? `${minutes} min ${remaining} s` : `${minutes} min`;
	}

	function syncEstimate() {
		if (!syncProgress?.estimated_total || !syncProgress.last_started_at || syncProgress.processed_count < 2) return null;
		const elapsed = (Date.now() - new Date(syncProgress.last_started_at).getTime()) / 1000;
		if (elapsed <= 0) return null;
		const rate = syncProgress.processed_count / elapsed;
		const remaining = Math.max(0, syncProgress.estimated_total - syncProgress.processed_count);
		return { rate, remaining: remaining / rate, percent: Math.min(100, Math.round(syncProgress.processed_count / syncProgress.estimated_total * 100)) };
	}

	function errorMessage(cause: unknown) {
		if (cause && typeof cause === 'object' && 'response' in cause) {
			const response = (cause as { response?: { data?: { message?: string; error?: string } } }).response;
			if (response?.data?.message) return response.data.message;
			if (response?.data?.error) return response.data.error;
		}
		return cause instanceof Error ? cause.message : 'Une erreur est survenue.';
	}

	async function loadAccounts() {
		loadingAccounts = true;
		try {
			accounts = $mailAccounts;
			if (!selectedAccountId && accounts.length) selectedAccountId = accounts[0].uuid;
			if (selectedAccountId && !accounts.some((account) => account.uuid === selectedAccountId)) {
				selectedAccountId = accounts[0]?.uuid ?? '';
			}
		} catch (cause) {
			error = errorMessage(cause);
		} finally {
			loadingAccounts = false;
		}
	}

	async function loadDrafts(accountId = selectedAccountId) {
		if (!accountId) { drafts = []; return; }
		try { drafts = await get(`/mail/accounts/${accountId}/drafts`); }
		catch (cause) { error = errorMessage(cause); }
	}

	async function loadFolders() {
		if (!selectedAccountId) { folders = []; return; }
		try {
			folders = await get(`/mail/accounts/${selectedAccountId}/folders`);
			if (selectedFolderId && !folders.some((folder) => folder.id === selectedFolderId)) {
				selectedFolderId = folders.find((folder) => folder.id === 'INBOX')?.id ?? folders[0]?.id ?? '';
			}
		} catch (cause) {
			error = errorMessage(cause);
		}
	}

	async function loadMessages() {
		if (!selectedAccountId) { messages = []; selectedMessage = null; threadMessages = []; return; }
		loadingMessages = true;
		error = '';
		try {
			const params = new URLSearchParams();
			if (selectedFolderId) params.set('folder_id', selectedFolderId);
			if (search.trim()) params.set('search', search.trim());
			params.set('limit', '50');
			nextPageToken = null;
			const page: MessagePage = await get(`/mail/accounts/${selectedAccountId}/messages?${params.toString()}`);
			messages = page.items ?? [];
			nextPageToken = page.next_page_token ?? null;
			if (selectedMessage && !messages.some((message) => message.id === selectedMessage?.id)) { selectedMessage = null; threadMessages = []; }
		} catch (cause) {
			error = errorMessage(cause);
		} finally {
			loadingMessages = false;
		}
	}

	async function loadMoreMessages() {
		if (!selectedAccountId || !nextPageToken || loadingMore) return;
		loadingMore = true;
		try {
			const params = new URLSearchParams({ limit: '50', page_token: nextPageToken });
			if (selectedFolderId) params.set('folder_id', selectedFolderId);
			if (search.trim()) params.set('search', search.trim());
			const page: MessagePage = await get(`/mail/accounts/${selectedAccountId}/messages?${params.toString()}`);
			const existing = new Set(messages.map((message) => message.id));
			messages = [...messages, ...(page.items ?? []).filter((message) => !existing.has(message.id))];
			nextPageToken = page.next_page_token ?? null;
		} catch (cause) {
			error = errorMessage(cause);
		} finally {
			loadingMore = false;
		}
	}

	async function loadSyncStatus(accountId = selectedAccountId) {
		if (!accountId) { syncProgress = null; return; }
		try {
			syncProgress = await get(`/mail/accounts/${accountId}/sync`);
		} catch {
			// The mailbox remains usable if progress history is unavailable.
		}
	}

	async function selectAccount(uuid: string) {
		selectedAccountId = uuid;
		selectedMessage = null;
		selectedFolderId = 'INBOX';
		syncProgress = null;
		await Promise.all([loadFolders(), loadMessages(), loadSyncStatus(uuid), loadDrafts(uuid)]);
		if (syncProgress?.status === 'syncing' && !nativeSearchProvider) void syncMailbox(false);
	}

	async function selectMessage(message: MailSummary) {
		if (!selectedAccountId) return;
		threadMessages = [];
		try {
			const detail: MailMessage = await get(`/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(message.id)}`);
			selectedMessage = detail;
			threadMessages = [detail];
			if (detail.thread_id && nativeSearchProvider) {
				try {
					const thread: MailMessage[] = await get(`/mail/accounts/${selectedAccountId}/threads/${encodeURIComponent(detail.thread_id)}`);
					if (thread.length) threadMessages = thread;
				} catch {
					// Keep the selected message readable if the provider cannot load its conversation.
				}
			}
			if (!message.is_read) {
				await put(`/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(message.id)}/read`, { value: true });
				messages = messages.map((item) => item.id === message.id ? { ...item, is_read: true } : item);
			}
		} catch (cause) {
			error = errorMessage(cause);
		}
	}


	async function syncMailbox(showNotice = true) {
		if (!selectedAccountId || syncing || nativeSearchProvider) return;
		syncing = true;
		error = '';
		notice = '';
		const accountId = selectedAccountId;
		const endpoint = `/mail/accounts/${accountId}/sync`;
		try {
			let status = await get(endpoint);
			if (status.status !== 'syncing') status = await post(endpoint, {});
			syncProgress = status;
			while (status.status === 'syncing') {
				await new Promise((resolve) => setTimeout(resolve, 2000));
				status = await get(endpoint);
				syncProgress = status;
			}
			if (status.status === 'error') throw new Error(status.last_error || 'La synchronisation a échoué.');
			await loadFolders();
			await loadMessages();
			const account = accounts.find((item) => item.uuid === accountId);
			if (account) { account.last_synced_at = new Date().toISOString(); account.status = 'connected'; account.last_error = null; }
			if (showNotice) notice = `Synchronisation terminée : ${status.processed_count ?? 0} email(s) traité(s).`;
		} catch (cause) {
			error = errorMessage(cause);
		} finally {
			syncing = false;
		}
	}

	function openComposer(message?: MailMessage) {
		showComposer = true;
		currentDraftId = null;
		draftSavedAt = null;
		composeFiles = [];
		composeAttachments = [];
		replyMessageId = message?.id ?? null;
		replyThreadId = message?.thread_id ?? null;
		composeTo = message?.reply_to?.[0]?.email ?? message?.from?.email ?? '';
		composeSubject = message ? (message.subject?.toLowerCase().startsWith('re:') ? message.subject : `Re: ${message.subject ?? ''}`) : '';
		composeBody = message ? '\n\n' + (message.body_text ?? '') : '';
	}

	async function addComposeFiles(event: Event) {
		const selected = Array.from((event.currentTarget as HTMLInputElement).files ?? []);
		composeFiles = [...composeFiles, ...selected];
		(event.currentTarget as HTMLInputElement).value = '';
		try {
			for (const file of selected) {
				const uploaded: UploadedFile = await uploadFile(file);
				composeAttachments = [...composeAttachments, { file_uuid: uploaded.uuid, filename: uploaded.filename, content_type: uploaded.mime_type, content_base64: '' }];
			}
			scheduleDraftSave();
		} catch (cause) { error = errorMessage(cause); }
	}

	function draftPayload() {
		return {
			to: composeTo.split(/[;,\n]/).map((email) => email.trim()).filter(Boolean).map((email) => ({ email, name: null })),
			cc: [], bcc: [], subject: composeSubject, body_text: composeBody, body_html: null,
			reply_to_message_id: replyMessageId, thread_id: replyThreadId, attachments: composeAttachments
		};
	}

	function scheduleDraftSave() {
		if (draftSaveTimer) clearTimeout(draftSaveTimer);
		draftSaveTimer = setTimeout(() => { void saveDraft(); }, 900);
	}

	async function saveDraft() {
		if (!selectedAccountId || !showComposer || draftSaving) return;
		const payload = draftPayload();
		if (!payload.to.length && !payload.subject.trim() && !composeBody.trim() && !payload.attachments.length) return;
		draftSaving = true;
		try {
			const saved: DraftRow = currentDraftId
				? await put(`/mail/accounts/${selectedAccountId}/drafts/${currentDraftId}`, payload)
				: await post(`/mail/accounts/${selectedAccountId}/drafts`, payload);
			currentDraftId = saved.uuid;
			draftSavedAt = saved.updated_at;
			drafts = [saved, ...drafts.filter((draft) => draft.uuid !== saved.uuid)];
		} catch (cause) { error = errorMessage(cause); }
		finally { draftSaving = false; }
	}

	function closeComposer() {
		if (draftSaveTimer) clearTimeout(draftSaveTimer);
		if (showComposer) void saveDraft();
		showComposer = false;
	}

	async function openDraft(draftId: string) {
		if (!selectedAccountId || !draftId) return;
		try {
			const draft: DraftRow = await get(`/mail/accounts/${selectedAccountId}/drafts/${draftId}`);
			currentDraftId = draft.uuid;
			composeTo = (draft.payload.to ?? []).map((item) => item.email).join(', ');
			composeSubject = draft.payload.subject ?? '';
			composeBody = draft.payload.body_text ?? '';
			composeAttachments = draft.payload.attachments ?? [];
			composeFiles = [];
			replyMessageId = draft.payload.reply_to_message_id ?? null;
			replyThreadId = draft.payload.thread_id ?? null;
			draftSavedAt = draft.updated_at;
			showComposer = true;
		} catch (cause) { error = errorMessage(cause); }
	}

	async function sendMail() {
		if (!selectedAccountId || sending) return;
		const recipients = composeTo.split(/[;,\n]/).map((email) => email.trim()).filter(Boolean);
		if (!recipients.length) { error = 'Ajoutez au moins un destinataire.'; return; }
		if (!composeBody.trim()) { error = 'Le message ne peut pas être vide.'; return; }
		sending = true;
		error = '';
		try {
			if (draftSaveTimer) clearTimeout(draftSaveTimer);
			const sent: { saved_to_sent?: boolean } = await post(`/mail/accounts/${selectedAccountId}/messages/send`, draftPayload());
			if (currentDraftId) {
				try { await api.delete(`/mail/accounts/${selectedAccountId}/drafts/${currentDraftId}`); }
				catch { /* The email was sent; a failed draft cleanup must not report a send failure. */ }
				drafts = drafts.filter((draft) => draft.uuid !== currentDraftId);
			}
			showComposer = false;
			composeFiles = [];
			composeAttachments = [];
			currentDraftId = null;
			composeBody = '';
			if (nativeSearchProvider) await loadMessages();
			else await syncMailbox(false);
			notice = sent.saved_to_sent === false
				? 'Email envoyé, mais la copie dans le dossier Envoyés du serveur IMAP a échoué.'
				: 'Email envoyé.';
		} catch (cause) {
			error = errorMessage(cause);
		} finally {
			sending = false;
		}
	}

	async function toggleStar(message: MailSummary) {
		if (!selectedAccountId) return;
		const value = !message.is_starred;
		try {
			await put(`/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(message.id)}/starred`, { value });
			messages = messages.map((item) => item.id === message.id ? { ...item, is_starred: value } : item);
			if (selectedMessage?.id === message.id) selectedMessage = { ...selectedMessage, is_starred: value };
		} catch (cause) {
			error = errorMessage(cause);
		}
	}

	async function trashMessage(message: MailSummary) {
		if (!selectedAccountId) return;
		try {
			await post(`/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(message.id)}/trash`, {});
			messages = messages.filter((item) => item.id !== message.id);
			if (selectedMessage?.id === message.id) selectedMessage = null;
			await loadMessages();
		} catch (cause) { error = errorMessage(cause); }
	}

	function formatDate(value: string | null) {
		if (!value) return '';
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '';
		return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
	}

	function senderLabel(address: MailAddress | null) {
		return address?.name?.trim() || address?.email || 'Expéditeur inconnu';
	}

	onMount(() => {
		void (async () => {
			await loadIntegration('gmail');
			await loadAccounts();
			if (!accounts.length) {
				await goto('/workspace/integrations');
				return;
			}
			if (selectedAccountId) {
				await loadFolders();
				await loadMessages();
				await loadSyncStatus();
				if (syncProgress?.status === 'syncing' && !nativeSearchProvider) void syncMailbox(false);
			}
		})();
		// Refresh the visible list frequently so newly arrived messages appear
		// without requiring a full mailbox synchronization each time.
		const refreshInterval = window.setInterval(() => {
			if (document.visibilityState === 'visible' && selectedAccountId && !loadingMessages) {
				void loadMessages();
				void loadFolders();
				void loadSyncStatus();
			}
		}, 30 * 1000);
		// IMAP incremental sync is less frequent; Gmail and Outlook list directly
		// from their providers and only need the lightweight refresh above.
		const syncInterval = window.setInterval(() => {
			if (document.visibilityState === 'visible' && selectedAccountId && !nativeSearchProvider && !syncing) {
				void syncMailbox(false);
			}
		}, 60 * 1000);
		return () => { window.clearInterval(refreshInterval); window.clearInterval(syncInterval); };
	});
</script>

<svelte:head>
	<title>Emails · Tabler</title>
</svelte:head>

<div class="flex h-[calc(100svh_-_var(--header-height)_-_1px)] min-h-[560px] min-w-0 flex-col overflow-hidden">
	<div class="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
		<div class="flex min-w-0 items-center gap-3">
			<div class="flex size-9 items-center justify-center rounded-lg bg-muted"><Mail class="size-4" /></div>
			<div class="min-w-0">
				<h1 class="text-base font-semibold">Messagerie</h1>
				<p class="text-xs text-muted-foreground">
				{#if selectedAccount}
					{selectedAccount.email} · {#if nativeSearchProvider}Recherche et synchronisation gérées par le fournisseur{:else if syncing}Synchronisation en cours · {syncProgress?.processed_count ?? 0} email(s) traité(s){:else if selectedAccount.status === 'connected'}Connecté{:else if selectedAccount.status === 'error'}Erreur de connexion{:else}En attente de synchronisation{/if}
				{:else}
					Connectez un compte email pour commencer
				{/if}
			</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			{#if accounts.length}
				<Select.Root type="single" value={selectedAccountId} onValueChange={(value) => { if (value) void selectAccount(value); }}>
					<Select.Trigger class="h-8 w-56 max-w-[42vw] text-xs">
						<Select.Value placeholder="Choisir un compte" />
					</Select.Trigger>
					<Select.Content align="end">
						{#each accounts as account (account.uuid)}
							<Select.Item value={account.uuid} label={account.email}>{account.email}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
				{#if !nativeSearchProvider}
				<HoverCard.Root openDelay={150} closeDelay={100}>
					<HoverCard.Trigger>
						<Button size="icon" variant="outline" aria-label="Synchroniser" title="Synchroniser" onclick={() => void syncMailbox()} disabled={syncing || loadingMessages}>
							{#if syncing}<LoaderCircle class="size-4 animate-spin" />{:else}<RefreshCw class="size-4" />{/if}
						</Button>
					</HoverCard.Trigger>
					<HoverCard.Content class="w-80" side="bottom" align="end">
						{@const estimate = syncEstimate()}
						<div class="space-y-2">
							<div class="flex items-center justify-between gap-2">
								<p class="text-sm font-medium">{syncing ? 'Synchronisation en cours' : syncProgress?.status === 'completed' ? 'Synchronisation terminée' : 'Synchronisation'}</p>
								{#if syncing}<LoaderCircle class="size-3.5 animate-spin text-primary" />{/if}
							</div>
							{#if syncProgress}
								{@const metadataCount = syncProgress.metadata_processed_count ?? syncProgress.processed_count}
								{@const contentCount = syncProgress.content_processed_count ?? 0}
								{@const metadataPercent = syncProgress.status === 'completed' ? 100 : syncProgress.estimated_total ? Math.min(100, Math.round(metadataCount / syncProgress.estimated_total * 100)) : 0}
								{@const contentPercent = metadataCount ? Math.min(100, Math.round(contentCount / metadataCount * 100)) : 0}
								<div class="space-y-3">
									<div class="space-y-1.5">
										<div class="flex items-center justify-between text-xs">
											<span class="font-medium">Métadonnées</span>
											<span class="tabular-nums text-muted-foreground">{metadataCount.toLocaleString()}{#if syncProgress.estimated_total} / {syncProgress.estimated_total.toLocaleString()}{/if}</span>
										</div>
										<div class="h-1.5 overflow-hidden rounded-full bg-muted">
											<div class="h-full rounded-full bg-primary transition-all" style="width: {metadataPercent}%"></div>
										</div>
										<p class="text-[10px] text-muted-foreground">{syncProgress.current_phase === 'metadata' ? 'Récupération des expéditeurs, sujets, dates et dossiers…' : metadataCount ? 'Métadonnées disponibles pour la recherche.' : 'En attente'}</p>
									</div>
									<div class="space-y-1.5">
										<div class="flex items-center justify-between text-xs">
											<span class="font-medium">Contenu des emails</span>
											<span class="tabular-nums text-muted-foreground">{contentCount.toLocaleString()} / {metadataCount.toLocaleString()}</span>
										</div>
										<div class="h-1.5 overflow-hidden rounded-full bg-muted">
											<div class="h-full rounded-full bg-emerald-500 transition-all" style="width: {contentPercent}%"></div>
										</div>
										<p class="text-[10px] text-muted-foreground">{syncProgress.current_phase === 'content' ? 'Téléchargement progressif des corps et pièces jointes…' : contentCount ? 'Contenus récupérés.' : 'En attente après les métadonnées'}</p>
									</div>
								</div>
								<div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
									{#if estimate}<span>{estimate.rate.toFixed(1)} email(s)/s</span><span>Environ {formatDuration(estimate.remaining)} restantes</span>{:else if syncing}<span>Estimation en cours…</span>{/if}
									<span>{syncProgress.page_count} lot(s)</span>
								</div>
								{#if syncProgress.last_error}<p class="text-xs text-destructive">{syncProgress.last_error}</p>{/if}
							{:else}
								<p class="text-xs text-muted-foreground">Aucune synchronisation enregistrée.</p>
							{/if}
						</div>
					</HoverCard.Content>
				</HoverCard.Root>
				{/if}
			{/if}
			{#if drafts.length}<Button size="sm" variant="outline" onclick={() => openDraft(drafts[0].uuid)} disabled={!selectedAccountId}>Brouillons ({drafts.length})</Button>{/if}
			<Button size="icon" variant="default" onclick={() => openComposer()} disabled={!selectedAccountId} aria-label="Nouveau message" title="Nouveau message"><PenLine class="size-4" /></Button>
		</div>
	</div>

	{#if error}
		<div class="mx-4 mt-3 flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"><CircleAlert class="size-4 shrink-0" />{error}<button class="ml-auto" onclick={() => error = ''}><X class="size-4" /></button></div>
	{:else if notice}
		<div class="mx-4 mt-3 flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"><Check class="size-4 shrink-0" />{notice}<button class="ml-auto" onclick={() => notice = ''}><X class="size-4" /></button></div>
	{/if}


	{#if loadingAccounts}
		<div class="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground"><LoaderCircle class="size-4 animate-spin" />Chargement des comptes…</div>
	{:else if !accounts.length}
		<div class="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">Redirection vers les intégrations…</div>
	{:else}
		<div class="flex min-h-0 flex-1">
			<aside class="hidden w-52 shrink-0 flex-col border-r p-2 sm:flex">
				<div class="px-2 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Boîtes</div>
				<button class="flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted {selectedFolderId === '' ? 'bg-muted font-medium' : 'text-muted-foreground'}" onclick={() => { selectedFolderId = ''; selectedMessage = null; loadMessages(); }}>
					<Mail class="size-4 shrink-0" /><span class="min-w-0 flex-1 truncate">Tous les messages</span>
				</button>
				{#each folders as folder (folder.id)}
					<button class="flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted {selectedFolderId === folder.id ? 'bg-muted font-medium' : 'text-muted-foreground'}" onclick={() => { selectedFolderId = folder.id; selectedMessage = null; loadMessages(); }}>
						<Inbox class="size-4 shrink-0" /><span class="min-w-0 flex-1 truncate">{folder.name}</span>
						{#if folder.unread_count}<span class="text-[10px] tabular-nums">{folder.unread_count}</span>{/if}
					</button>
				{/each}
			</aside>
			<section class="w-full min-w-0 flex-col border-r md:flex md:w-[360px] md:shrink-0" class:flex={!selectedMessage} class:hidden={!!selectedMessage}>
				<div class="border-b p-3">
					<div class="relative">
						<Search class="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
						<input class="h-8 w-full rounded-md border bg-background pl-8 pr-3 text-xs outline-none focus:ring-1 focus:ring-ring" placeholder="Rechercher dans les emails…" bind:value={search} onkeydown={(event) => event.key === 'Enter' && loadMessages()} />
					</div>
					<div class="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
						<span class="hidden min-w-0 truncate sm:inline">{folders.find((folder) => folder.id === selectedFolderId)?.name ?? 'Tous les emails'}</span>
						<select class="h-7 min-w-0 max-w-40 rounded border bg-background px-1 text-[11px] sm:hidden" value={selectedFolderId} onchange={(event) => { selectedFolderId = event.currentTarget.value; selectedMessage = null; loadMessages(); }}>
							<option value="">Tous les messages</option>
							{#each folders as folder (folder.id)}<option value={folder.id}>{folder.name}</option>{/each}
						</select>
						<span class="shrink-0">{messages.length} message(s) · {unreadCount} non lu(s)</span>
					</div>
				</div>
				<div class="min-h-0 flex-1 overflow-y-auto">
					{#if loadingMessages}
						<div class="flex justify-center p-8"><LoaderCircle class="size-4 animate-spin text-muted-foreground" /></div>
					{:else if !messages.length}
						<div class="p-8 text-center text-xs text-muted-foreground">Aucun email dans ce dossier.</div>
					{:else}
						{#each messages as message (message.id)}
							<button class="flex w-full flex-col gap-1 border-b px-3 py-3 text-left transition-colors hover:bg-muted/50 {selectedMessage?.id === message.id ? 'bg-muted' : ''} {message.is_read ? 'text-muted-foreground' : ''}" onclick={() => selectMessage(message)}>
								<div class="flex items-center gap-2">
									<span class="min-w-0 flex-1 truncate text-xs {message.is_read ? '' : 'font-semibold text-foreground'}">{senderLabel(message.from)}</span>
									<span class="shrink-0 text-[10px]">{formatDate(message.received_at)}</span>
								</div>
								<div class="flex items-center gap-1.5">
									<span class="min-w-0 flex-1 truncate text-xs {message.is_read ? 'font-medium' : 'font-semibold text-foreground'}">{message.subject || '(Sans objet)'}</span>
									{#if message.has_attachments}<Paperclip class="size-3 shrink-0" />{/if}
									{#if !message.is_read}<span class="size-1.5 rounded-full bg-primary"></span>{/if}
								</div>
								<p class="line-clamp-2 text-[11px]">{message.snippet || 'Aucun aperçu disponible'}</p>
							</button>
							{/each}
						{#if nextPageToken}
							<div class="p-3"><Button class="w-full" size="sm" variant="outline" onclick={loadMoreMessages} disabled={loadingMore}>{#if loadingMore}<LoaderCircle class="mr-2 size-3.5 animate-spin" />{/if}Charger plus</Button></div>
						{/if}
					{/if}
				</div>
			</section>
			<section class="min-w-0 flex-1 flex-col md:flex" class:flex={!!selectedMessage} class:hidden={!selectedMessage}>
				{#if selectedMessage}
					<div class="flex items-center justify-between gap-2 border-b px-4 py-3">
						<div class="flex min-w-0 items-center gap-2"><Button size="icon-sm" variant="ghost" class="md:hidden" onclick={() => selectedMessage = null}><ArrowLeft class="size-4" /></Button><div class="min-w-0"><h2 class="truncate text-sm font-semibold">{selectedMessage.subject || '(Sans objet)'}</h2><p class="text-[11px] text-muted-foreground">{formatDate(selectedMessage.received_at)}</p></div></div>
						<div class="flex shrink-0 items-center gap-1">
							<Button size="icon-sm" variant="ghost" title={selectedMessage.is_starred ? "Retirer des favoris" : "Ajouter aux favoris"} onclick={() => toggleStar(selectedMessage!)}><Star class={selectedMessage.is_starred ? 'size-4 fill-current text-amber-500' : 'size-4'} /></Button>
							<Button size="icon-sm" variant="ghost" title="Répondre" onclick={() => openComposer(selectedMessage!)}><Reply class="size-4" /></Button>
							<Button size="icon-sm" variant="ghost" title="Mettre à la corbeille" onclick={() => trashMessage(selectedMessage!)}><Trash2 class="size-4" /></Button>
						</div>
					</div>
					<div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-5">
						{#if threadMessages.length > 1}
							<div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
								<span>{threadMessages.length} messages dans cette discussion</span>
								<span>Du plus ancien au plus récent</span>
							</div>
						{/if}
						{#each threadMessages as threadMessage (threadMessage.id)}
							<article class="rounded-lg border bg-card p-4">
								<div class="mb-3 border-b pb-3">
									<div class="flex flex-wrap items-center justify-between gap-2">
										<p class="text-sm font-medium">{senderLabel(threadMessage.from)}</p>
										<p class="text-xs text-muted-foreground">{formatDate(threadMessage.received_at)}</p>
									</div>
									<p class="text-xs text-muted-foreground">{threadMessage.from?.email}</p>
									<p class="mt-1 text-xs text-muted-foreground">À : {threadMessage.to.map((address) => address.email).join(', ')}</p>
									{#if threadMessage.cc.length}<p class="mt-1 text-xs text-muted-foreground">Cc : {threadMessage.cc.map((address) => address.email).join(', ')}</p>{/if}
								</div>
								{#if threadMessage.body_html}
									<iframe title="Contenu de l'email" sandbox="" srcdoc={threadMessage.body_html} class="min-h-64 w-full border-0"></iframe>
								{:else}
									<pre class="whitespace-pre-wrap break-words font-sans text-sm leading-6">{threadMessage.body_text || threadMessage.snippet || ''}</pre>
								{/if}
								{#if threadMessage.attachments.length}
									<div class="mt-4 border-t pt-3"><p class="mb-2 text-xs font-semibold">Pièces jointes</p>
										{#each threadMessage.attachments as attachment (attachment.id)}
											<a class="mb-1 flex items-center gap-2 rounded-md border px-3 py-2 text-xs hover:bg-muted" href={`${api.defaults.baseURL}/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(threadMessage.id)}/attachments/${encodeURIComponent(attachment.id)}`} target="_blank" rel="noreferrer"><FileIcon class="size-4" /><span class="min-w-0 flex-1 truncate">{attachment.filename}</span><span class="text-muted-foreground">{attachment.size ? `${Math.round(attachment.size / 1024)} Ko` : ''}</span></a>
										{/each}
									</div>
								{/if}
							</article>
						{/each}
					</div>
				{:else}
					<div class="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground"><MailOpen class="size-8 opacity-40" /><p>Sélectionnez un email pour le lire</p></div>
				{/if}
			</section>
		</div>
	{/if}
</div>

{#if showComposer}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" role="presentation" onclick={(event) => event.target === event.currentTarget && closeComposer()}>
		<div class="flex max-h-[min(760px,90svh)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border bg-background shadow-xl" role="dialog" aria-modal="true" aria-label="Nouveau message">
			<div class="flex items-center justify-between border-b px-4 py-3"><div><h2 class="text-sm font-semibold">{replyMessageId ? 'Répondre' : 'Nouveau message'}</h2><p class="text-[11px] text-muted-foreground">{draftSaving ? 'Enregistrement…' : draftSavedAt ? 'Brouillon enregistré' : 'Brouillon automatique'}</p></div><div class="flex items-center gap-2">{#if drafts.length}<select class="h-8 max-w-40 rounded-md border bg-background px-2 text-xs" value={currentDraftId ?? ''} onchange={(event) => openDraft(event.currentTarget.value)}><option value="">Brouillons…</option>{#each drafts as draft (draft.uuid)}<option value={draft.uuid}>{draft.payload.subject || 'Sans objet'}</option>{/each}</select>{/if}<Button size="icon-sm" variant="ghost" onclick={closeComposer}><X class="size-4" /></Button></div></div>
			<div class="flex flex-col gap-3 overflow-y-auto p-4">
				<label class="flex items-center gap-3 text-xs"><span class="w-16 shrink-0 text-muted-foreground">À</span><input class="h-8 min-w-0 flex-1 border-b bg-transparent text-sm outline-none focus:border-primary" bind:value={composeTo} oninput={scheduleDraftSave} placeholder="adresse@exemple.com" /></label>
				<label class="flex items-center gap-3 text-xs"><span class="w-16 shrink-0 text-muted-foreground">Objet</span><input class="h-8 min-w-0 flex-1 border-b bg-transparent text-sm outline-none focus:border-primary" bind:value={composeSubject} oninput={scheduleDraftSave} placeholder="Objet du message" /></label>
				<textarea class="min-h-56 resize-y rounded-md border bg-background p-3 text-sm leading-6 outline-none focus:ring-1 focus:ring-ring" bind:value={composeBody} oninput={scheduleDraftSave} placeholder="Écrivez votre message…"></textarea>
				{#if composeAttachments.length}
					<div class="flex flex-wrap gap-2">{#each composeAttachments as file, index (file.file_uuid ?? file.filename + index)}<span class="flex max-w-full items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs"><Paperclip class="size-3" /><span class="max-w-48 truncate">{file.filename}</span><button onclick={() => { composeAttachments = composeAttachments.filter((_, i) => i !== index); composeFiles = composeFiles.filter((item) => item.name !== file.filename); scheduleDraftSave(); }}><X class="size-3" /></button></span>{/each}</div>
				{/if}
				<input bind:this={fileInput} type="file" multiple class="hidden" onchange={addComposeFiles} />
			</div>
			<div class="flex items-center justify-between border-t px-4 py-3"><Button size="sm" variant="outline" onclick={() => fileInput?.click()}><Paperclip class="mr-1.5 size-3.5" />Joindre un fichier</Button><div class="flex gap-2"><Button size="sm" variant="ghost" onclick={closeComposer}>Fermer</Button><Button size="sm" onclick={sendMail} disabled={sending}>{#if sending}<LoaderCircle class="mr-1.5 size-3.5 animate-spin" />{:else}<Send class="mr-1.5 size-3.5" />{/if}Envoyer</Button></div></div>
		</div>
	</div>
{/if}
