import { createTypeRegistry } from '../registry';
import type { Integration } from './integration-type';
import GeminiApiSettings from './gemini-api/gemini-api-settings.svelte';
import { loadGeminiConfig } from './gemini-api/gemini-api-state';
import GmailSettings from './gmail/gmail-settings.svelte';
import OutlookSettings from './outlook/outlook-settings.svelte';
import ImapSettings from './imap/imap-settings.svelte';
import { get } from '#lib/api';
import { registerMailAccounts, type MailAccount } from '#lib/registry/mail/mail-accounts-registry';

export const integrations = createTypeRegistry<Integration>();

export function registerIntegration(integration: Integration) {
	return integrations.register(integration);
}

/**
 * Enregistre les intégrations natives et charge les connexions email disponibles.
 */
export function registerIntegrations() {
	registerIntegration({
		type: 'gemini-api',
		name: 'Google Gemini',
		logo: '/integrations/gemini.webp',
		description: 'Gérez plusieurs clés API Google Gemini et choisissez la connexion utilisée par Tabler.',
		component: GeminiApiSettings,
		async onLoad() {
			await loadGeminiConfig();
		}
	});
	registerIntegration({
		type: 'outlook',
		name: 'Outlook',
		logo: '/integrations/outlook.svg',
		description: 'Connectez vos comptes Outlook et Microsoft 365 pour envoyer, recevoir et rechercher vos emails depuis Tabler.',
		component: OutlookSettings,
		async onLoad() {
			const accounts = await get('/mail/accounts') as MailAccount[];
			registerMailAccounts(accounts);
		}
	});
	registerIntegration({
		type: 'imap',
		name: 'IMAP',
		logo: '/integrations/imap.svg',
		description: 'Connectez une boîte mail via IMAP et indexez localement son contenu pour une recherche rapide.',
		component: ImapSettings,
		async onLoad() {
			const accounts = await get('/mail/accounts') as MailAccount[];
			registerMailAccounts(accounts);
		}
	});
	registerIntegration({
		type: 'gmail',
		name: 'Gmail',
		logo: '/integrations/gmail.webp',
		description: 'Connectez vos comptes Gmail pour envoyer, recevoir et rechercher vos emails depuis Tabler.',
		component: GmailSettings,
		async onLoad() {
			const accounts = await get('/mail/accounts') as MailAccount[];
			registerMailAccounts(accounts);
		}
	});
}

/** Charge les données d'une intégration sans ouvrir son écran de configuration. */
export async function loadIntegration(type: string) {
	const integration = integrations.get(type);
	if (!integration) throw new Error(`Integration "${type}" is not registered.`);
	await integration.onLoad();
}
