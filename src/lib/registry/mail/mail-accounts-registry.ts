import { writable } from 'svelte/store';

export type MailAccount = {
	uuid: string;
	provider_id: string;
	name: string;
	email: string;
	status: string;
	last_error: string | null;
	last_synced_at: string | null;
	updated_at: string;
};

export const mailAccounts = writable<MailAccount[]>([]);

export function registerMailAccounts(accounts: MailAccount[]) {
	mailAccounts.set(accounts);
}
