<script lang="ts">
	import LogoWithText from "#lib/components/logo-with-text.svelte";
	import RegisterForm from "#lib/components/register-form.svelte";
</script>

<div class="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
  <div class="flex w-full max-w-sm flex-col gap-6">
    <a href="##" class="flex items-center gap-2 self-center font-medium">
        <LogoWithText></LogoWithText>
    </a>
    <RegisterForm />
  </div>
</div>
