<script lang="ts">
	import * as Drawer from "#lib/components/ui/drawer/index.js";
	import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
	import {
		FieldGroup,
		Field,
		FieldLabel,
		FieldDescription,
	} from "#lib/components/ui/field/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { post } from "../../../api";
    
 
	let {open = $bindable(false), onCreate = () => {}} = $props();
    
	const id = $props.id();

    let plural_name = $state("");
	let singular_name = $state("");
	let symbol = $state("#");
	let loading = $state(false);
	let error = $state("");
    
    async function handleConfirm() {
        loading = true

        try {
            const request = await post("/custom-tables", {
                plural_name,
                singular_name,
                symbol,
            })
            open = false
			onCreate(request.data)
        } catch (error) {
            
        }

        loading = false
    }
	
</script>
 
<Drawer.Root bind:open direction="right">
	<Drawer.Content>
		<Drawer.Header>
			<Drawer.Title>Crée votre nouveau tableau</Drawer.Title>
			<Drawer.Description>Stocker vos client, contact, factures,... Crée des tableaux adapté a votre activité.</Drawer.Description>
		</Drawer.Header>
		<div class="flex-1 overflow-y-auto p-4">
			<form>
				<FieldGroup>
					<Field>
						<FieldLabel for="plural_name-{id}">Nom pluriel</FieldLabel>
						<Input
							bind:value={plural_name}
							id="plural_name-{id}"
							placeholder="clients"
							required
							disabled={loading}
						/>
					</Field>
					<Field>
						<FieldLabel for="singular_name-{id}">Nom singulier</FieldLabel>
						<Input
							bind:value={singular_name}
							id="singular_name-{id}"
							placeholder="client"
							required
							disabled={loading}
						/>
					</Field>
					<Field>
						<FieldLabel for="symbol-{id}">Symbole</FieldLabel>
						<Input
							bind:value={symbol}
							id="symbol-{id}"
							placeholder="#"
							required
							disabled={loading}
						/>
					</Field>

					{#if error}
						<p class="text-sm text-destructive" role="alert">{error}</p>
					{/if}
				</FieldGroup>
			</form>
		</div>
		<Drawer.Footer>
        <Button onclick={handleConfirm} disabled={loading} class="h-[34px]">
            {loading ? "Création..." : "Créer"}
        </Button>
			<Drawer.Close class={buttonVariants({ variant: "outline" })}>Cancel</Drawer.Close>
		</Drawer.Footer>
	</Drawer.Content>
</Drawer.Root>