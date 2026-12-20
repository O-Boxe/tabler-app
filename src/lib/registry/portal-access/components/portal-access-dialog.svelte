<script lang="ts">
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import ChooseField from '#lib/registry/custom-table-fields/components/choose-field.svelte';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Check, DoorOpen, InfoIcon } from '@lucide/svelte';
	import { del, post, put } from '#lib/api.js';
	import { toast } from 'svelte-sonner';
	import RelationInput from '#lib/registry/custom-table-fields/field-types/relation/components/RelationInput.svelte';
	import type {
		RelationFieldConfig,
		RelationFieldValue
	} from '#lib/registry/custom-table-fields/field-types/relation/types.ts';
	import {
		portal_accesses,
		registerPortalAccesses
	} from '#lib/registry/portal-access/portal-accesses-registry.ts';
	import * as Empty from '#lib/components/ui/empty/index.ts';

	let {
		open = $bindable(false),
		table_uuid
	}: {
		open?: boolean;
		table_uuid: string;
	} = $props();

	let table = $derived(customTables.get(table_uuid));

	let update_mode = $state(false);

	let error = $state<string | null>(null);
	let saving = $state(false);
	let inviting = $state(false);
	let invitationSaving = $state(false);
	let selectedRecordId: RelationFieldValue = $state(null);
	let invitation = $state<PortalInvitationResponse | null>(null);

	let login_field_uuid: string | null = $state(null);
	let firstname_field_uuid: string | null = $state(null);
	let lastname_field_uuid: string | null = $state(null);
	let email_field_uuid: string | null = $state(null);
	let role_field_uuid: string | null = $state(null);
	let access_field_uuid: string | null = $state(null);

	let ps = portal_accesses.selectAll();
	let target_portal_access = $derived($ps.find((ps) => ps.table_uuid === table_uuid));
	let relationConfig: RelationFieldConfig = $derived({ table_uuid });
	let qrCodeUrl = $derived(
		invitation
			? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(invitation.creation_code)}`
			: ''
	);

	type PortalInvitationResponse = {
		uuid: string;
		portal_access_uuid: string;
		record_id: number;
		creation_code: string;
		expires_at: string;
	};

	function errorMessage(requestError: unknown) {
		if (typeof requestError === 'object' && requestError !== null && 'response' in requestError) {
			const response = requestError.response;
			if (typeof response === 'object' && response !== null && 'data' in response) {
				const data = response.data;
				if (
					typeof data === 'object' &&
					data !== null &&
					'error' in data &&
					typeof data.error === 'string'
				) {
					return data.error;
				}
			}
		}
		return 'Une erreur est survenue !';
	}

	$effect(() => {
		if (open) {
			update_mode = false;
			error = null;
			inviting = false;
			invitationSaving = false;
			selectedRecordId = null;
			invitation = null;
		}
	});
	$effect(() => {
		if (target_portal_access) {
			login_field_uuid = target_portal_access.login_field_uuid;
			firstname_field_uuid = target_portal_access.firstname_field_uuid;
			lastname_field_uuid = target_portal_access.lastname_field_uuid;
			email_field_uuid = target_portal_access.email_field_uuid;
			role_field_uuid = target_portal_access.role_field_uuid;
			access_field_uuid = target_portal_access.access_field_uuid;
		} else {
			login_field_uuid = null;
			firstname_field_uuid = null;
			lastname_field_uuid = null;
			email_field_uuid = null;
			role_field_uuid = null;
			access_field_uuid = null;
		}
	});

	async function save() {
		saving = true;

		try {
			if (update_mode && !target_portal_access) {
				saving = false;
				return;
			}

			await (update_mode ? put : post)(
				'/portal-access' + (update_mode ? `/${target_portal_access?.uuid}` : ''),
				{
					table_uuid,
					login_field_uuid,
					firstname_field_uuid,
					lastname_field_uuid,
					email_field_uuid,
					role_field_uuid,
					access_field_uuid
				}
			);
			await registerPortalAccesses();
			open = false;
			toast.success('Succès !', {
				description: "L'accès au portail à été activé avec succès !"
			});
		} catch (requestError) {
			toast.error('Erreur !', {
				description: errorMessage(requestError)
			});
		}

		saving = false;
	}

	async function handleDelete() {
		saving = true;

		try {
			const request = await del('/portal-access/' + target_portal_access?.uuid);
			await registerPortalAccesses();
			open = false;
			toast.success('Succès !', {
				description: "L'accès au portail à été supprimer avec succès !"
			});
		} catch (requestError) {
			toast.error('Erreur !', {
				description: errorMessage(requestError)
			});
		}

		saving = false;
	}

	async function inviteRecord() {
		if (!target_portal_access || selectedRecordId === null) return;

		invitationSaving = true;
		try {
			invitation = (await post(
				`/portal-access/${target_portal_access.uuid}/records/${encodeURIComponent(String(selectedRecordId))}/invite`,
				{}
			)) as PortalInvitationResponse;
			toast.success('Invitation créée', {
				description: 'Le QR code et le code de création sont prêts.'
			});
		} catch (requestError) {
			toast.error('Erreur !', {
				description: errorMessage(requestError)
			});
		} finally {
			invitationSaving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<DoorOpen class="size-4"></DoorOpen>
				Accès au portail</Dialog.Title
			>
			<Dialog.Description>
				Configurez l’accès au portail pour les entrées du tableau « {table?.plural_name ?? ''} ».
			</Dialog.Description>
		</Dialog.Header>
		{#if target_portal_access && !update_mode}
			<Empty.Root>
				<Empty.Header>
					<Empty.Media variant="icon">
						<Check />
					</Empty.Media>
					<Empty.Title>Accès activé pour ce tableaux</Empty.Title>
					<Empty.Description>
						Les utilisateur activé et invité peuvent accèdé au portail.
					</Empty.Description>
				</Empty.Header>
				<Empty.Content class="justify-center gap-2">
					<Button disabled={saving || inviting} onclick={() => (inviting = true)}>
						Inviter un utilisateur
					</Button>
				</Empty.Content>
				<!-- <Button variant="link" href="##" class="text-muted-foreground" size="sm">
		Learn More <ArrowUpRightIcon />
	</Button> -->
			</Empty.Root>

			{#if inviting}
								<div class="w-full max-w-full overflow-hidden mt-4 space-y-4 rounded-xl border border-border bg-muted/20 p-4">

					<div>
						<h3 class="font-medium">Inviter un utilisateur</h3>
						<p class="text-sm text-muted-foreground">
							Sélectionnez l’enregistrement qui recevra l’accès au portail.
						</p>
					</div>

					<Field.Field>
						<Field.Label>Enregistrement à inviter</Field.Label>
						<RelationInput
							value={selectedRecordId}
							config={relationConfig}
							onChange={(value) => (selectedRecordId = value)}
						/>
					</Field.Field>

					<div class="flex justify-end gap-2">
						<Button
							variant="outline"
							disabled={invitationSaving}
							onclick={() => {
								inviting = false;
								invitation = null;
								selectedRecordId = null;
							}}
						>
							Annuler
						</Button>
						<Button disabled={invitationSaving || selectedRecordId === null} onclick={inviteRecord}>
							{invitationSaving ? 'Invitation...' : 'Inviter'}
						</Button>
					</div>

					{#if invitation}
						<div
							class="flex flex-col items-center gap-3 rounded-lg border border-border bg-background p-4"
						>
							<p class="text-sm font-medium">Invitation prête</p>
							<img
								class="size-52 rounded-md border border-border bg-white p-2"
								src={qrCodeUrl}
								alt="QR code de l’invitation"
							/>
							<div class="text-center">
								<p class="text-xs text-muted-foreground">Code de création</p>
								<p class="font-mono text-lg font-semibold tracking-widest select-all">
									{invitation.creation_code}
								</p>
							</div>
						</div>
					{/if}
				</div>
			{/if}
		{:else}
			<div class="space-y-6">
				<section class="space-y-3"></section>
				<Field.Group>
					<Field.Field>
						<Field.Label>Identifiant de connexion</Field.Label>
						<ChooseField
							bind:field_uuid={login_field_uuid}
							{table_uuid}
							types="text"
							required_field
							unique_field
						></ChooseField>
					</Field.Field>
					<Field.Field>
						<Field.Label>Prénom</Field.Label>
						<ChooseField
							bind:field_uuid={firstname_field_uuid}
							{table_uuid}
							types="text"
							required_field
						></ChooseField>
					</Field.Field>
					<Field.Field>
						<Field.Label>Nom</Field.Label>
						<ChooseField
							bind:field_uuid={lastname_field_uuid}
							{table_uuid}
							types="text"
							required_field
						></ChooseField>
					</Field.Field>
					<Field.Field>
						<Field.Label>Email</Field.Label>
						<ChooseField
							bind:field_uuid={email_field_uuid}
							{table_uuid}
							types="text"
							required_field
						></ChooseField>
					</Field.Field>
					<Field.Field>
						<Field.Label>Compte activé</Field.Label>
						<ChooseField bind:field_uuid={access_field_uuid} {table_uuid} types="boolean"
						></ChooseField>
					</Field.Field>
					<Field.Field>
						<Field.Label>Rôle</Field.Label>
						<ChooseField bind:field_uuid={role_field_uuid} {table_uuid} types="role" required_field
						></ChooseField>
					</Field.Field>
				</Field.Group>
				<section class="space-y-3">
					<Alert.Root>
						<InfoIcon />
						<Alert.Title>Pour activer l'accès au portail vous devez avoir :</Alert.Title>
						<Alert.Description>
							<ul class="ms-4 list-disc [&>li]:mt-2">
								<li>
									Identifiant : l'identifiant utilisé pour se connecter (champs texte obligatoire et
									unique).
								</li>
								<li>Prénom : le champ texte contenant le prénom de l'utilisateur.</li>
								<li>Nom : le champ texte contenant le nom de l'utilisateur.</li>
								<li>Email : le champ texte contenant l'adresse email de l'utilisateur.</li>
								<li>Rôle : définit le rôle associé au compte (champs role obligatoire).</li>
								<li>
									Compte activé : indique si le compte est autorisé à accéder au portail (champs
									booléen).
								</li>
							</ul>
						</Alert.Description>
					</Alert.Root>
				</section>

				{#if error}
					<p class="text-sm text-destructive" role="alert">{error}</p>
				{/if}
			</div>
		{/if}

		<Dialog.Footer>
			{#if !target_portal_access || update_mode}
				<Button variant="outline" onclick={() => (open = false)} disabled={saving}>Annuler</Button>
				<Button onclick={save} disabled={saving}>
					{saving ? 'Sauvegarde...' : 'Enregistrer'}
				</Button>
			{:else}
				<Button
					disabled={saving}
					variant="secondary"
					onclick={() => {
						update_mode = true;
					}}>Modifier</Button
				>
				<Button disabled={saving} variant="destructive" onclick={handleDelete}
					>Supprimmer l'accès au portail</Button
				>
			{/if}
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
