<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { get, post } from '#lib/api';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button';
	import { LoaderCircle, Mail, Plus, Trash2 } from '@lucide/svelte';
	import { mailAccounts, registerMailAccounts, type MailAccount } from '#lib/registry/mail/mail-accounts-registry';

	let accounts = $state<MailAccount[]>([]);
	let loading = $state(true);
	let saving = $state(false);
	let removing = $state<string | null>(null);
	let name = $state('');
	let email = $state('');
	let host = $state('');
	let port = $state('993');
	let username = $state('');
	let password = $state('');
	let smtpHost = $state('');
	let smtpPort = $state('587');
	let smtpSecurity = $state('starttls');
	let smtpUsername = $state('');
	let smtpPassword = $state('');

	function message(error: any) {
		return error?.response?.data?.error ?? error?.response?.data?.message ?? error?.message ?? 'Une erreur est survenue.';
	}

	async function refreshAccounts() {
		const result = await get('/mail/accounts') as MailAccount[];
		accounts = result.filter((account) => account.provider_id === 'imap');
		registerMailAccounts(result);
	}

	onMount(() => {
		accounts = $mailAccounts.filter((account) => account.provider_id === 'imap');
		void refreshAccounts().catch((error) => toast.error('Impossible de charger les comptes IMAP', { description: message(error) })).finally(() => loading = false);
	});

	async function connectImap() {
		if (!name.trim() || !email.trim() || !host.trim() || !username.trim() || !password) {
			toast.error('Complète tous les champs pour connecter la boîte.');
			return;
		}
		saving = true;
		try {
			const account = await post('/mail/accounts', {
				provider_id: 'imap',
				name: name.trim(),
				email: email.trim(),
				credentials: {
					imap_host: host.trim(),
					imap_port: Number(port) || 993,
					username: username.trim(),
					password,
					smtp_host: smtpHost.trim(),
					smtp_port: Number(smtpPort) || 587,
					smtp_security: smtpSecurity,
					smtp_username: smtpUsername.trim() || username.trim(),
					smtp_password: smtpPassword || password
				},				config: {}
			}) as MailAccount;
			await post(`/mail/accounts/${account.uuid}/sync`, {});
			password = '';
			await refreshAccounts();
			toast.success('Boîte IMAP connectée. Synchronisation démarrée.');
			await goto('/workspace/emails');
		} catch (error) {
			toast.error('Connexion IMAP impossible', { description: message(error) });
		} finally {
			saving = false;
		}
	}

	async function removeAccount(account: MailAccount) {
		if (!confirm(`Déconnecter ${account.email} ?`)) return;
		removing = account.uuid;
		try {
			const { del } = await import('#lib/api');
			await del(`/mail/accounts/${account.uuid}`);
			await refreshAccounts();
			toast.success('Compte IMAP déconnecté');
		} catch (error) {
			toast.error('Impossible de déconnecter le compte', { description: message(error) });
		} finally {
			removing = null;
		}
	}
</script>

<div class="flex flex-col gap-4">
	<div class="rounded-lg border p-4">
		<div class="flex items-start gap-3">
			<div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted"><Mail class="size-5" /></div>
			<div class="min-w-0 flex-1">
				<h2 class="text-sm font-semibold">Connexion IMAP</h2>
				<p class="mt-1 text-xs text-muted-foreground">Connecte une boîte mail via IMAP sécurisé (TLS). Utilise un mot de passe d’application si ton fournisseur l’exige.</p>
			</div>
		</div>
		<form class="mt-4 grid gap-3 sm:grid-cols-2" onsubmit={(event) => { event.preventDefault(); void connectImap(); }}>
			<label class="grid gap-1 text-xs">Nom du compte<input class="h-9 rounded-md border bg-background px-3 text-sm" bind:value={name} placeholder="Boîte professionnelle" /></label>
			<label class="grid gap-1 text-xs">Adresse email<input class="h-9 rounded-md border bg-background px-3 text-sm" type="email" bind:value={email} placeholder="contact@exemple.com" /></label>
			<label class="grid gap-1 text-xs">Serveur IMAP<input class="h-9 rounded-md border bg-background px-3 text-sm" bind:value={host} placeholder="imap.exemple.com" /></label>
			<label class="grid gap-1 text-xs">Port TLS<input class="h-9 rounded-md border bg-background px-3 text-sm" type="number" bind:value={port} /></label>
			<label class="grid gap-1 text-xs">Identifiant IMAP<input class="h-9 rounded-md border bg-background px-3 text-sm" bind:value={username} autocomplete="username" /></label>
			<label class="grid gap-1 text-xs">Mot de passe IMAP<input class="h-9 rounded-md border bg-background px-3 text-sm" type="password" bind:value={password} autocomplete="new-password" /></label>
			<div class="sm:col-span-2 mt-2 border-t pt-3">
				<h3 class="text-sm font-medium">Envoi SMTP</h3>
				<p class="mt-1 text-xs text-muted-foreground">Les identifiants IMAP sont réutilisés par défaut si tu ne renseignes pas d’identifiants SMTP spécifiques.</p>
			</div>
			<label class="grid gap-1 text-xs">Serveur SMTP<input class="h-9 rounded-md border bg-background px-3 text-sm" bind:value={smtpHost} placeholder="smtp.exemple.com" /></label>
			<label class="grid gap-1 text-xs">Port SMTP<input class="h-9 rounded-md border bg-background px-3 text-sm" type="number" bind:value={smtpPort} /></label>
			<label class="grid gap-1 text-xs">Sécurité SMTP<select class="h-9 rounded-md border bg-background px-3 text-sm" bind:value={smtpSecurity}><option value="starttls">STARTTLS (587)</option><option value="tls">TLS direct (465)</option><option value="none">Aucun chiffrement</option></select></label>
			<label class="grid gap-1 text-xs">Identifiant SMTP (facultatif)<input class="h-9 rounded-md border bg-background px-3 text-sm" bind:value={smtpUsername} autocomplete="username" placeholder="Identifiant IMAP par défaut" /></label>
			<label class="grid gap-1 text-xs">Mot de passe SMTP (facultatif)<input class="h-9 rounded-md border bg-background px-3 text-sm" type="password" bind:value={smtpPassword} autocomplete="new-password" placeholder="Mot de passe IMAP par défaut" /></label>
			<div class="sm:col-span-2 flex justify-end">
				<Button type="submit" size="sm" disabled={saving}>
					{#if saving}<LoaderCircle class="mr-1.5 size-3.5 animate-spin" />{:else}<Plus class="mr-1.5 size-3.5" />{/if}
					Connecter et synchroniser
				</Button>
			</div>
		</form>
	</div>
	<div class="rounded-lg border p-4">
		<h2 class="text-sm font-semibold">Boîtes IMAP connectées</h2>
		<div class="mt-3 space-y-2">
			{#if loading}
				<div class="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground"><LoaderCircle class="size-4 animate-spin" />Chargement des comptes…</div>
			{:else if !accounts.length}
				<div class="rounded-md border border-dashed p-6 text-center text-xs text-muted-foreground">Aucun compte IMAP connecté.</div>
			{:else}
				{#each accounts as account (account.uuid)}
					<div class="flex items-center gap-3 rounded-md border px-3 py-2.5">
						<Mail class="size-4 shrink-0 text-muted-foreground" />
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-medium">{account.email}</p>
							<p class="text-[11px] text-muted-foreground">{account.status === 'connected' ? 'Connecté' : account.status === 'error' ? account.last_error || 'Erreur de connexion' : 'Synchronisation en attente'}</p>
						</div>
						<Button size="icon-sm" variant="ghost" class="text-muted-foreground hover:text-destructive" aria-label={`Déconnecter ${account.email}`} disabled={removing !== null} onclick={() => void removeAccount(account)}>
							{#if removing === account.uuid}<LoaderCircle class="size-4 animate-spin" />{:else}<Trash2 class="size-4" />{/if}
						</Button>
					</div>
				{/each}
			{/if}
		</div>
	</div>
</div>
