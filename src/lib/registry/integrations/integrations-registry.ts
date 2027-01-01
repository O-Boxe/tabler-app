import { createTypeRegistry } from '../registry';
import type { Integration } from './integration-type';
import GeminiApiSettings from './gemini-api/gemini-api-settings.svelte';
import { loadGeminiConfig } from './gemini-api/gemini-api-state';

export const integrations = createTypeRegistry<Integration>();

export function registerIntegration(integration: Integration) {
	return integrations.register(integration);
}

/**
 * Point d'entrée pour enregistrer les intégrations natives de Tabler.
 * Les modules peuvent également appeler registerIntegration() directement.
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
}
