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
	import { localizeHref } from '#lib/path.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let { class: className, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();

	const id = $props.id();

	let password = $state('');
	let identifier = $state('');
	let creation_code = $state('');

	let loading = $state(false);
	let error = $state('');

	async function login(event: SubmitEvent) {
		event.preventDefault();

		if (loading) return;

		loading = true;
		error = '';

		try {
			await post('/portal-auth/password', {
				identifier,
				creation_code,
                password
			});

			// Le serveur a enregistré les cookies automatiquement.
			await goto(localizeHref('/login'));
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
			<Card.Title class="text-xl">Configuration de votre accès</Card.Title>
			<Card.Description>Entré votre identifiant et le code d'invitation</Card.Description>
		</Card.Header>

		<Card.Content>
			<form onsubmit={login}>
				<FieldGroup>
					<Field>
						<FieldLabel for="identifier-{id}">Identifiant</FieldLabel>
						<Input
							bind:value={identifier}
							id="identifier-{id}"
							type="identifier"
							placeholder="m@example.com"
							required
							disabled={loading}
						/>
					</Field>

					<Field>
						<div class="flex items-center">
							<FieldLabel for="creation_code-{id}">Code d'invitation</FieldLabel>
						</div>

						<Input
							bind:value={creation_code}
							id="creation_code-{id}"
							type="password"
							placeholder="ddf1c0a550953cef9556f947c2e8c70faa3cd06643578c784b96fd96c6db638a"
							required
							disabled={loading}
						/>
					</Field>

                    <Field>
                        <FieldLabel for="password-{id}">Mot de passe</FieldLabel>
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
							{loading ? 'Création...' : 'Créer'}
						</Button>

						<FieldDescription class="text-center">
							Vous avez deja un compte ?
							<a href={localizeHref('/login')}>Se connecter</a>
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
