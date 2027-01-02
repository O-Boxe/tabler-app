<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { get } from '#lib/api';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button';
	import { LoaderCircle, Mail, Plus, Trash2 } from '@lucide/svelte';
	import { mailAccounts, registerMailAccounts, type MailAccount } from '#lib/registry/mail/mail-accounts-registry';

	let accounts = $state<MailAccount[]>([]);
	let loading = $state(true);
	let connecting = $state(false);
	let removing = $state<string | null>(null);

	function message(error: any) {
		return error?.response?.data?.error ?? error?.response?.data?.message ?? error?.message ?? 'Une erreur est survenue.';
	}

	async function refreshAccounts() {
		const result = await get('/mail/accounts') as MailAccount[];
		accounts = result.filter((account) => account.provider_id === 'outlook');
		registerMailAccounts(result);
	}

	onMount(() => {
		accounts = $mailAccounts.filter((account) => account.provider_id === 'outlook');
		void refreshAccounts().catch((error) => toast.error('Impossible de charger les comptes Outlook', { description: message(error) })).finally(() => loading = false);
	});

	async function connectOutlook() {
		connecting = true;
		let popup: Window | null = window.open('about:blank', 'tabler-outlook-oauth', 'width=620,height=760');
		try {
			if (!popup) throw new Error('Autorisez les fenêtres popup pour connecter Outlook.');
			const before = new Map(accounts.map((account) => [account.uuid, account.updated_at]));
			const response = await get('/mail/oauth/outlook/start');
			popup.location.href = response.authorization_url;
			const startedAt = Date.now();
			while (!popup.closed && Date.now() - startedAt < 180000) {
				await new Promise((resolve) => setTimeout(resolve, 1500));
				const refreshed = await get('/mail/accounts') as MailAccount[];
				const changed = refreshed.find((account) => account.provider_id === 'outlook' && (!before.has(account.uuid) || before.get(account.uuid) !== account.updated_at));
				if (changed) {
					accounts = refreshed;
					registerMailAccounts(refreshed);
					popup.close();
					toast.success(`Compte ${changed.email} connecté`);
					await goto('/workspace/emails');
					return;
				}
			}
			if (!popup.closed) popup.close();
			await refreshAccounts();
		} catch (error) {
			popup?.close();
			toast.error('Connexion Outlook impossible', { description: message(error) });
		} finally {
			connecting = false;
		}
	}

	async function removeAccount(account: MailAccount) {
		if (!confirm(`Déconnecter ${account.email} ?`)) return;
		removing = account.uuid;
		try {
			const { del } = await import('#lib/api');
			await del(`/mail/accounts/${account.uuid}`);
			await refreshAccounts();
			toast.success('Compte Outlook déconnecté');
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
				<h2 class="text-sm font-semibold">Comptes Outlook</h2>
				<p class="mt-1 text-xs text-muted-foreground">Connectez les boîtes Outlook qui seront disponibles dans la messagerie Tabler.</p>
			</div>
			<Button size="sm" onclick={connectOutlook} disabled={connecting}>
				{#if connecting}<LoaderCircle class="mr-1.5 size-3.5 animate-spin" />{:else}<Plus class="mr-1.5 size-3.5" />{/if}
				Connecter Outlook
			</Button>
		</div>
		<div class="mt-4 space-y-2">
			{#if loading}
				<div class="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground"><LoaderCircle class="size-4 animate-spin" />Chargement des comptes…</div>
			{:else if !accounts.length}
				<div class="rounded-md border border-dashed p-6 text-center text-xs text-muted-foreground">Aucun compte Outlook connecté.</div>
			{:else}
				{#each accounts as account (account.uuid)}
					<div class="flex items-center gap-3 rounded-md border px-3 py-2.5">
						<Mail class="size-4 shrink-0 text-muted-foreground" />
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-medium">{account.email}</p>
							<p class="text-[11px] text-muted-foreground">{account.status === 'connected' ? 'Connecté' : account.status === 'error' ? account.last_error || 'Erreur de connexion' : 'En attente de synchronisation'}</p>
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
