<script lang="ts">
	import { post } from '#lib/api.js';
	import { PdfEditor } from '#lib/registry/pdf-editor/components';

	let pdfEditor: typeof PdfEditor | undefined;

	async function generatePdf() {
		if (!pdfEditor) return;

		const document = pdfEditor.submit();

		const blob = await post(
			'/pdf',
			{ document },
			{ responseType: 'blob' }
		);

		const url = URL.createObjectURL(blob);

		const link = window.document.createElement('a');
		link.href = url;
		link.download = 'document.pdf';

		window.document.body.appendChild(link);
		link.click();
		link.remove();

		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
</script>

<!-- <button onclick={generatePdf}>
	Récupérer le document
</button> -->

<PdfEditor bind:this={pdfEditor} />