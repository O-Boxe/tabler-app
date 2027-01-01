import { createTypeRegistry } from '../registry';
import type { Integration } from './integration-type';

export const integrations = createTypeRegistry<Integration>();

export function registerIntegration(integration: Integration) {
	return integrations.register(integration);
}

/**
 * Point d'entrée pour enregistrer les intégrations natives de Tabler.
 * Les modules peuvent également appeler registerIntegration() directement.
 */
export function registerIntegrations() {
	// Les intégrations sont enregistrées ici au fur et à mesure de leur ajout.
}
