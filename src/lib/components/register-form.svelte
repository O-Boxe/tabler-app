
<script lang="ts">
	import * as Card from "#lib/components/ui/card/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import {
		FieldGroup,
		Field,
		FieldLabel,
		FieldDescription,
	} from "#lib/components/ui/field/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { cn } from "#lib/utils.js";
	import { goto } from "$app/navigation";
	import { post } from "#lib/api";
	import type { HTMLAttributes } from "svelte/elements";

	let { class: className, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();

	const id = $props.id();

	let firstname = $state("");
	let lastname = $state("");
	let email = $state("");
	let password = $state("");
	let confirmPassword = $state("");
	let loading = $state(false);
	let error = $state("");

	async function login(event: SubmitEvent) {
		event.preventDefault();

		if (loading) return;

		loading = true;
		error = "";

		try {
			await post("/users", {
				firstname,
				lastname,
				email,
				password
			});

			// Le serveur a enregistré les cookies automatiquement.
			await goto("/login");
		} catch (err: any) {
			error = err.response?.data?.message
				|| "Email ou mot de passe incorrect.";
		} finally {
			loading = false;
		}
	}
</script>

<div class={cn("flex flex-col gap-6", className)} {...restProps}>
	<Card.Root>
		<Card.Header class="text-center">
			<Card.Title class="text-xl">Welcome back</Card.Title>
			<Card.Description>Login with your credentials</Card.Description>
		</Card.Header>

		<Card.Content>
			<form onsubmit={login}>
				<FieldGroup>
					<Field class="grid grid-cols-2 gap-4">
						<Field>
							<FieldLabel for="firstname-{id}">Prénom</FieldLabel>
							<Input
								bind:value={firstname}
								id="firstname-{id}"
								placeholder="John"
								required
								disabled={loading}
							/>
						</Field>
						<Field>
							<FieldLabel for="lastname-{id}">Nom</FieldLabel>
							<Input
								bind:value={lastname}
								id="lastname-{id}"
								placeholder="Doe"
								required
								disabled={loading}
							/>
						</Field>

					</Field>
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
							<FieldLabel for="password-{id}">Password</FieldLabel>
							<a href="/forgot-password" class="ms-auto text-sm underline-offset-4 hover:underline">
								Forgot your password?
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
						<FieldDescription>Le mot de passe doit faire au moin 8 charactères, contenir une majuscule, une minuscule et un charactère spécial.</FieldDescription>
					</Field>
					<Field>
						<FieldLabel for="confirm-password-{id}">Confirmation du mot de passe</FieldLabel>
						<Input
							bind:value={confirmPassword}
							id="confirm-password-{id}"
							type="confirm-password"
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
							{loading ? "Création..." : "Créer"}
						</Button>

						<FieldDescription class="text-center">
							Vous avez deja un compte ? <a href="/login">Se connecter</a>
						</FieldDescription>
					</Field>
				</FieldGroup>
			</form>
		</Card.Content>
	</Card.Root>

	<FieldDescription class="px-6 text-center">
		By clicking continue, you agree to our <a href="/terms">Terms of Service</a>
		and <a href="/privacy">Privacy Policy</a>.
	</FieldDescription>
</div>
