import { writable } from 'svelte/store';
import { get } from '#lib/api.js';

export type GeminiConfig = {
	api_key_configured?: boolean;
	masked_api_key?: string | null;
	model?: string | null;
};

export const geminiConfig = writable<GeminiConfig | null>(null);

export async function loadGeminiConfig() {
	const config = await get('/integrations/gemini-api') as GeminiConfig;
	geminiConfig.set(config ?? {});
	return config;
}
