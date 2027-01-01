import type { Component } from 'svelte';

export interface Integration {
	type: string;
	name: string;
	logo: string;
	description: string;
	component: Component;
	onLoad?: () => void | Promise<void>;
}
