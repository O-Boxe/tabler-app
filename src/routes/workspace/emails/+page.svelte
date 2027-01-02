<script lang="ts">
	import { onMount } from 'svelte';
	import { api, get, post, put } from '#lib/api';
	import { uploadFile, type UploadedFile } from '#lib/services/files';
	import { Button } from '#lib/components/ui/button';
	import {
		ArrowLeft, Check, CircleAlert, File as FileIcon,
		Inbox, LoaderCircle, Mail, MailOpen, Paperclip, PenLine, Plus, RefreshCw,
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

	let accounts = $state<MailAccount[]>([]);
	let selectedAccountId = $state('');
	let folders = $state<MailFolder[]>([]);
	let selectedFolderId = $state('INBOX');
	let messages = $state<MailSummary[]>([]);
	let nextPageToken = $state<string | null>(null);
	let loadingMore = $state(false);
	let selectedMessage = $state<MailMessage | null>(null);
	let search = $state('');
	let loadingAccounts = $state(true);
	let loadingMessages = $state(false);
	let syncing = $state(false);
	let syncProgress = $state<{ status: string; processed_count: number; page_count: number; estimated_total: number | null; current_phase: string; last_started_at: string | null; last_ping_at: string | null; last_error: string | null } | null>(null);
	let connecting = $state(false);
	let sending = $state(false);
	let error = $state('');
	let notice = $state('');
	let showComposer = $state(false);
	let composeTo = $state('');
	let composeSubject = $state('');
	let composeBody = $state('');
	let composeFiles = $state<File[]>([]);
	let replyMessageId = $state<string | null>(null);
	let replyThreadId = $state<string | null>(null);
	let fileInput: HTMLInputElement;

	const selectedAccount = $derived(accounts.find((account) => account.uuid === selectedAccountId) ?? null);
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
			accounts = await get('/mail/accounts');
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
		if (!selectedAccountId) { messages = []; selectedMessage = null; return; }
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
			if (selectedMessage && !messages.some((message) => message.id === selectedMessage?.id)) selectedMessage = null;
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

	async function selectAccount(uuid: string) {
		selectedAccountId = uuid;
		selectedMessage = null;
		selectedFolderId = 'INBOX';
		await loadFolders();
		await loadMessages();
	}

	async function selectMessage(message: MailSummary) {
		if (!selectedAccountId) return;
		try {
			selectedMessage = await get(`/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(message.id)}`);
			if (!message.is_read) {
				await put(`/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(message.id)}/read`, { value: true });
				messages = messages.map((item) => item.id === message.id ? { ...item, is_read: true } : item);
			}
		} catch (cause) {
			error = errorMessage(cause);
		}
	}

	async function connectGmail() {
		connecting = true;
		error = '';
		notice = '';
		let popup: Window | null = window.open('about:blank', 'tabler-gmail-oauth', 'width=620,height=760');
		try {
			if (!popup) throw new Error('Le navigateur a bloqué la fenêtre de connexion. Autorisez les fenêtres popup puis réessayez.');
			const response = await get('/mail/oauth/google/start');
			popup.location.href = response.authorization_url;
			const initialUpdatedAt = new Map(accounts.map((account) => [account.uuid, account.updated_at]));
			const startedAt = Date.now();
			while (!popup.closed && Date.now() - startedAt < 180000) {
				await new Promise((resolve) => setTimeout(resolve, 1500));
				const refreshed: MailAccount[] = await get('/mail/accounts');
				const created = refreshed.find((account) => !initialUpdatedAt.has(account.uuid) || initialUpdatedAt.get(account.uuid) !== account.updated_at);
				if (created) {
					accounts = refreshed;
					selectedAccountId = created.uuid;
					popup.close();
					notice = `Le compte ${created.email} est connecté. Première synchronisation en cours…`;
					await loadFolders();
					await syncMailbox();
					return;
				}
			}
			if (!popup.closed) popup.close();
			await loadAccounts();
			const newlyConnected = accounts.find((account) => !initialUpdatedAt.has(account.uuid) || initialUpdatedAt.get(account.uuid) !== account.updated_at);
			if (newlyConnected) {
				selectedAccountId = newlyConnected.uuid;
				await loadFolders();
				await syncMailbox();
			} else {
				notice = 'La fenêtre de connexion a été fermée.';
			}
		} catch (cause) {
			popup?.close();
			error = errorMessage(cause);
		} finally {
			connecting = false;
		}
	}

	async function syncMailbox(showNotice = true) {
		if (!selectedAccountId || syncing) return;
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
		composeFiles = [];
		replyMessageId = message?.id ?? null;
		replyThreadId = message?.thread_id ?? null;
		composeTo = message?.reply_to?.[0]?.email ?? message?.from?.email ?? '';
		composeSubject = message ? (message.subject?.toLowerCase().startsWith('re:') ? message.subject : `Re: ${message.subject ?? ''}`) : '';
		composeBody = message ? '\n\n' + (message.body_text ?? '') : '';
	}

	function addComposeFiles(event: Event) {
		const selected = Array.from((event.currentTarget as HTMLInputElement).files ?? []);
		composeFiles = [...composeFiles, ...selected];
		(event.currentTarget as HTMLInputElement).value = '';
	}

	async function sendMail() {
		if (!selectedAccountId || sending) return;
		const recipients = composeTo.split(/[;,\n]/).map((email) => email.trim()).filter(Boolean);
		if (!recipients.length) { error = 'Ajoutez au moins un destinataire.'; return; }
		if (!composeBody.trim()) { error = 'Le message ne peut pas être vide.'; return; }
		sending = true;
		error = '';
		try {
			const attachments = [];
			for (const file of composeFiles) {
				const uploaded: UploadedFile = await uploadFile(file);
				attachments.push({ file_uuid: uploaded.uuid, filename: uploaded.filename, content_type: uploaded.mime_type, content_base64: '' });
			}
			await post(`/mail/accounts/${selectedAccountId}/messages/send`, {
				to: recipients.map((email) => ({ email, name: null })),
				cc: [], bcc: [], subject: composeSubject,
				body_text: composeBody, body_html: null,
				reply_to_message_id: replyMessageId, thread_id: replyThreadId,
				attachments
			});
			showComposer = false;
			composeFiles = [];
			composeBody = '';
			await syncMailbox(false);
			notice = 'Email envoyé.';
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
			await loadAccounts();
			if (selectedAccountId) {
				await loadFolders();
				await loadMessages();
				try {
					const status = await get(`/mail/accounts/${selectedAccountId}/sync`);
					if (status.status === 'syncing') void syncMailbox(false);
				} catch { /* The initial account load remains usable if status polling fails. */ }
			}
		})();
		const interval = window.setInterval(() => {
			if (document.visibilityState === 'visible' && selectedAccountId) void syncMailbox(false);
		}, 5 * 60 * 1000);
		return () => window.clearInterval(interval);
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
					{selectedAccount.email} · {syncing ? `Synchronisation en cours · ${syncProgress?.processed_count ?? 0} email(s) traité(s)` : selectedAccount.status === 'connected' ? 'Connecté' : selectedAccount.status === 'error' ? 'Erreur de connexion' : 'En attente de synchronisation'}
				{:else}
					Connectez un compte email pour commencer
				{/if}
			</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			{#if accounts.length}
				<select class="h-8 max-w-56 rounded-md border bg-background px-2 text-xs" value={selectedAccountId} onchange={(event) => selectAccount(event.currentTarget.value)}>
					{#each accounts as account (account.uuid)}
						<option value={account.uuid}>{account.email}</option>
					{/each}
				</select>
				<Button size="sm" variant="outline" onclick={syncMailbox} disabled={syncing || loadingMessages}>
					{#if syncing}<LoaderCircle class="mr-1.5 size-3.5 animate-spin" />{:else}<RefreshCw class="mr-1.5 size-3.5" />{/if}
					Synchroniser
				</Button>
			{/if}
			<Button size="sm" onclick={() => openComposer()} disabled={!selectedAccountId}><PenLine class="mr-1.5 size-3.5" />Nouveau message</Button>
			<Button size="sm" variant="outline" onclick={connectGmail} disabled={connecting}>
				{#if connecting}<LoaderCircle class="mr-1.5 size-3.5 animate-spin" />{:else}<Plus class="mr-1.5 size-3.5" />{/if}
				Connecter Gmail
			</Button>
		</div>
	</div>

	{#if error}
		<div class="mx-4 mt-3 flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"><CircleAlert class="size-4 shrink-0" />{error}<button class="ml-auto" onclick={() => error = ''}><X class="size-4" /></button></div>
	{:else if notice}
		<div class="mx-4 mt-3 flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"><Check class="size-4 shrink-0" />{notice}<button class="ml-auto" onclick={() => notice = ''}><X class="size-4" /></button></div>
	{/if}

	{#if syncProgress}
		{@const estimate = syncEstimate()}
		<div class="mx-4 mt-3 rounded-lg border bg-card px-3 py-3">
			<div class="flex items-center justify-between gap-3">
				<div class="flex min-w-0 items-center gap-2 text-xs font-medium">
					{#if syncing}<LoaderCircle class="size-3.5 animate-spin text-primary" />{:else if syncProgress.status === 'completed'}<Check class="size-3.5 text-emerald-600" />{:else}<CircleAlert class="size-3.5 text-destructive" />{/if}
					{syncProgress.status === 'completed' ? 'Synchronisation terminée' : syncProgress.status === 'error' ? 'Synchronisation interrompue' : syncProgress.current_phase === 'discovering' ? 'Récupération des dossiers' : syncProgress.current_phase === 'queued' ? 'Préparation de la synchronisation' : 'Indexation des emails'}
				</div>
				<span class="shrink-0 text-[11px] tabular-nums text-muted-foreground">{syncProgress.processed_count.toLocaleString()} {#if syncProgress.estimated_total} / {syncProgress.estimated_total.toLocaleString()}{:else}email(s){/if}</span>
			</div>
			{#if syncProgress.estimated_total}
				<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-primary transition-all" style="width: {estimate?.percent ?? 0}%"></div></div>
			{:else}
				<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div class="h-full w-1/3 animate-pulse rounded-full bg-primary"></div></div>
			{/if}
			<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
				{#if estimate}
					<span>{estimate.rate.toFixed(1)} email(s)/s</span><span>Environ {formatDuration(estimate.remaining)} restantes</span>
				{:else if syncing}
					<span>Estimation en cours de calcul…</span>
				{/if}
				<span>{syncProgress.page_count} lot(s) traité(s)</span>
				{#if syncProgress.last_ping_at}<span>Activité : {new Date(syncProgress.last_ping_at).toLocaleTimeString()}</span>{/if}
			</div>
			{#if syncProgress.last_error}<p class="mt-2 text-xs text-destructive">{syncProgress.last_error}</p>{/if}
		</div>
	{/if}

	{#if loadingAccounts}
		<div class="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground"><LoaderCircle class="size-4 animate-spin" />Chargement des comptes…</div>
	{:else if !accounts.length}
		<div class="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
			<div class="flex size-14 items-center justify-center rounded-2xl bg-muted"><Mail class="size-7 text-muted-foreground" /></div>
			<h2 class="text-lg font-semibold">Votre messagerie Tabler</h2>
			<p class="max-w-md text-sm text-muted-foreground">Connectez votre compte Gmail pour synchroniser vos emails, effectuer des recherches, répondre et envoyer des pièces jointes depuis Tabler.</p>
			<Button onclick={connectGmail} disabled={connecting}>{#if connecting}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<Plus class="mr-2 size-4" />{/if}Connecter Gmail</Button>
		</div>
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
						<div class="p-8 text-center text-xs text-muted-foreground">Aucun email dans ce dossier. Lancez une synchronisation si nécessaire.</div>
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
					<div class="flex min-h-0 flex-1 flex-col overflow-y-auto p-5">
						<div class="mb-4 border-b pb-4">
							<p class="text-sm font-medium">{senderLabel(selectedMessage.from)}</p>
							<p class="text-xs text-muted-foreground">{selectedMessage.from?.email}</p>
							<p class="mt-1 text-xs text-muted-foreground">À : {selectedMessage.to.map((address) => address.email).join(', ')}</p>
						</div>
						{#if selectedMessage.body_html}
							<iframe title="Contenu de l'email" sandbox="" srcdoc={selectedMessage.body_html} class="min-h-64 h-full w-full border-0"></iframe>
						{:else}
						<pre class="whitespace-pre-wrap break-words font-sans text-sm leading-6">{selectedMessage.body_text || selectedMessage.snippet || ''}</pre>
						{/if}
						{#if selectedMessage.attachments.length}
							<div class="mt-6 border-t pt-4"><p class="mb-2 text-xs font-semibold">Pièces jointes</p>
								{#each selectedMessage.attachments as attachment (attachment.id)}
									<a class="mb-1 flex items-center gap-2 rounded-md border px-3 py-2 text-xs hover:bg-muted" href={`${api.defaults.baseURL}/mail/accounts/${selectedAccountId}/messages/${encodeURIComponent(selectedMessage.id)}/attachments/${encodeURIComponent(attachment.id)}`} target="_blank" rel="noreferrer"><FileIcon class="size-4" /><span class="min-w-0 flex-1 truncate">{attachment.filename}</span><span class="text-muted-foreground">{attachment.size ? `${Math.round(attachment.size / 1024)} Ko` : ''}</span></a>
								{/each}
							</div>
						{/if}
					</div>
				{:else}
					<div class="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground"><MailOpen class="size-8 opacity-40" /><p>Sélectionnez un email pour le lire</p></div>
				{/if}
			</section>
		</div>
	{/if}
</div>

{#if showComposer}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" role="presentation" onclick={(event) => event.target === event.currentTarget && (showComposer = false)}>
		<div class="flex max-h-[min(760px,90svh)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border bg-background shadow-xl" role="dialog" aria-modal="true" aria-label="Nouveau message">
			<div class="flex items-center justify-between border-b px-4 py-3"><h2 class="text-sm font-semibold">{replyMessageId ? 'Répondre' : 'Nouveau message'}</h2><Button size="icon-sm" variant="ghost" onclick={() => showComposer = false}><X class="size-4" /></Button></div>
			<div class="flex flex-col gap-3 overflow-y-auto p-4">
				<label class="flex items-center gap-3 text-xs"><span class="w-16 shrink-0 text-muted-foreground">À</span><input class="h-8 min-w-0 flex-1 border-b bg-transparent text-sm outline-none focus:border-primary" bind:value={composeTo} placeholder="adresse@exemple.com" /></label>
				<label class="flex items-center gap-3 text-xs"><span class="w-16 shrink-0 text-muted-foreground">Objet</span><input class="h-8 min-w-0 flex-1 border-b bg-transparent text-sm outline-none focus:border-primary" bind:value={composeSubject} placeholder="Objet du message" /></label>
				<textarea class="min-h-56 resize-y rounded-md border bg-background p-3 text-sm leading-6 outline-none focus:ring-1 focus:ring-ring" bind:value={composeBody} placeholder="Écrivez votre message…"></textarea>
				{#if composeFiles.length}
					<div class="flex flex-wrap gap-2">{#each composeFiles as file, index (file.name + index)}<span class="flex max-w-full items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs"><Paperclip class="size-3" /><span class="max-w-48 truncate">{file.name}</span><button onclick={() => composeFiles = composeFiles.filter((_, i) => i !== index)}><X class="size-3" /></button></span>{/each}</div>
				{/if}
				<input bind:this={fileInput} type="file" multiple class="hidden" onchange={addComposeFiles} />
			</div>
			<div class="flex items-center justify-between border-t px-4 py-3"><Button size="sm" variant="outline" onclick={() => fileInput?.click()}><Paperclip class="mr-1.5 size-3.5" />Joindre un fichier</Button><div class="flex gap-2"><Button size="sm" variant="ghost" onclick={() => showComposer = false}>Annuler</Button><Button size="sm" onclick={sendMail} disabled={sending}>{#if sending}<LoaderCircle class="mr-1.5 size-3.5 animate-spin" />{:else}<Send class="mr-1.5 size-3.5" />{/if}Envoyer</Button></div></div>
		</div>
	</div>
{/if}
