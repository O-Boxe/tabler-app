<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		FieldGroup,
		Field,
		FieldLabel,
		FieldDescription
	} from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';
	import { goto } from '$app/navigation';
	import { post } from '#lib/api';
	import type { HTMLAttributes } from 'svelte/elements';
	import { user } from '#lib/user.js';
	import { get } from '#lib/api.js';
	import { registerCustomTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { registerDefaultFieldType } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { localizeHref } from '#lib/path.js';

	let { class: className, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();

	const id = $props.id();

	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');

	async function login(event: SubmitEvent) {
		event.preventDefault();

		if (loading) return;

		loading = true;
		error = '';

		try {
			await post('/auth/login', {
				email,
				password
			});

			// Le serveur a enregistré les cookies automatiquement.
			await goto(localizeHref('/workspace'));

			user.set(await get('auth/session'));

			registerCustomTables();

			registerDefaultFieldType();
		} catch (err: any) {
			error = err.response?.data?.message || 'Email ou mot de passe incorrect.';
		} finally {
			loading = false;
		}
	}
</script>

<div class={cn('flex flex-col gap-6', className)} {...restProps}>
	<Card.Root>
		<Card.Header class="text-center">
			<Card.Title class="text-xl">Heureux de vous revoir</Card.Title>
			<Card.Description>Connecté vous avec vos identifiant</Card.Description>
		</Card.Header>

		<Card.Content>
			<form onsubmit={login}>
				<FieldGroup>
					<Field>
						<FieldLabel for="email-{id}">Email</FieldLabel>
						<Input
							bind:value={email}
							id="email-{id}"
							type="email"
							placeholder="m@example.com"
							required
							disabled={loading}
						/>
					</Field>

					<Field>
						<div class="flex items-center">
							<FieldLabel for="password-{id}">Mot de passe</FieldLabel>
							<a
								href={localizeHref('/forgot-password')}
								class="ms-auto text-sm underline-offset-4 hover:underline"
							>
								Mot de passe oublié ?
							</a>
						</div>

						<Input
							bind:value={password}
							id="password-{id}"
							type="password"
							placeholder="Exemple4251."
							required
							disabled={loading}
						/>
					</Field>

					{#if error}
						<p class="text-sm text-destructive" role="alert">{error}</p>
					{/if}

					<Field>
						<Button type="submit" disabled={loading}>
							{loading ? 'Connexion...' : 'Se connecter'}
						</Button>

						<FieldDescription class="text-center">
							Vous avez un code d'invitation ?
							<a href={localizeHref('/register')}>Configurer mon accès</a>
						</FieldDescription>
					</Field>
				</FieldGroup>
			</form>
		</Card.Content>
	</Card.Root>

	<FieldDescription class="px-6 text-center">
		By clicking continue, you agree to our <a href={localizeHref('/terms')}>Terms of Service</a>
		and <a href={localizeHref('/privacy')}>Privacy Policy</a>.
	</FieldDescription>
</div>
