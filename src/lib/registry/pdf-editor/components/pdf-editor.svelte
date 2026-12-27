<script lang="ts">
	import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
	import { pdfEditorMenuRegistry } from '../pdf-editor-menu-registry';
	import { createPdfEditorRepository } from '../pdf-editor-repository.svelte';
	import type { PdfEditorComponent } from '../pdf-editor-types';
	import PdfComponentRenderer from './pdf-component-renderer.svelte';
	import * as ContextMenu from '#lib/components/ui/context-menu';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu';
	import { ChevronDown, Eye, File } from '@lucide/svelte';
	import { post } from '#lib/api.js';
	import { toast } from 'svelte-sonner';
	
	const editor = createPdfEditorRepository();
	const pageId = editor.create('page', { format: 'A4', orientation: 'portrait', padding: 40 });

	let selectedId = $state<number>(pageId);
	let selectedComponent = $state<PdfEditorComponent | undefined>(editor.get(pageId));
	let treeVersion = $state(0);
	let isCtrlPressed = $state(false);
	let editorRoot: HTMLDivElement;
	let contextMenuOpen = $state(false);
	let contextTargetId = $state<number | null>(null);

	async function previewPdf() {
		// Open the tab synchronously from the menu interaction to avoid popup blockers.
		const previewWindow = window.open('about:blank', '_blank');
		if (!previewWindow) {
			toast.error('Le navigateur a bloqué la fenêtre d’aperçu PDF.');
			return;
		}

		previewWindow.opener = null;

		try {
			const document = submit();
			const blob = await post('/pdf', { document }, { responseType: 'blob' });
			const pdfBlob = blob instanceof Blob
				? blob
				: new Blob([blob], { type: 'application/pdf' });
			const url = URL.createObjectURL(pdfBlob);

			previewWindow.location.href = url;
			// Keep the URL alive long enough for the browser PDF viewer to load it.
			window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
		} catch (error) {
			previewWindow.close();
			console.error('PDF preview generation failed:', error);
			toast.error(
				error instanceof Error ? error.message : 'Impossible de générer l’aperçu PDF.'
			);
		}
	}

	function clearCtrlHover() {
		editorRoot?.querySelectorAll('.pdf-editor-node-ctrl-parent').forEach((node) => {
			node.classList.remove('pdf-editor-node-ctrl-parent');
		});
	}

	function updateCtrlHover() {
		clearCtrlHover();
		if (!isCtrlPressed || !editorRoot) return;

		const hoveredNodes = editorRoot.querySelectorAll<HTMLElement>('.pdf-component-node:hover');
		const hoveredNode = hoveredNodes.item(hoveredNodes.length - 1);
		const parentNode = hoveredNode?.parentElement?.closest<HTMLElement>('.pdf-component-node');
		parentNode?.classList.add('pdf-editor-node-ctrl-parent');
	}

	function handleWorkspaceContextMenu(event: MouseEvent) {
		const target = event.target;
		if (!(target instanceof Element)) {
			contextTargetId = null;
			return;
		}

		const componentElement = target.closest<HTMLElement>('[data-pdf-component-id]');
		const layerElement = target.closest<HTMLElement>('[data-pdf-layer-id]');
		const id = Number(componentElement?.dataset.pdfComponentId ?? layerElement?.dataset.pdfLayerId);

		contextTargetId = Number.isSafeInteger(id) && id > 0 ? id : null;
		if (contextTargetId !== null) {
			selectComponent(contextTargetId);
		} else {
			event.preventDefault();
		}
	}

	function removeComponent(componentId: number) {
		if (componentId === pageId) return;
		const parentId = editor.findParentId(componentId);
		if (parentId !== undefined) editor.removeChild(parentId, componentId);
		editor.removeTree(componentId);
		contextMenuOpen = false;
		contextTargetId = null;
		selectComponent(parentId ?? pageId);
	}

	function duplicateComponent(componentId: number) {
		if (componentId === pageId) return;
		const parentId = editor.findParentId(componentId);
		if (parentId === undefined) return;
		const duplicateId = editor.duplicateTree(componentId);
		if (duplicateId !== undefined) {
			const parent = editor.get(parentId);
			const index = parent?.children.indexOf(componentId) ?? -1;
			editor.addChild(parentId, duplicateId, index + 1);
			contextMenuOpen = false;
			contextTargetId = null;
			selectComponent(duplicateId);
		}
	}

	function moveComponentToEdge(componentId: number, edge: 'first' | 'last') {
		if (componentId === pageId) return;
		const parentId = editor.findParentId(componentId);
		if (parentId === undefined) return;
		const parent = editor.get(parentId);
		if (!parent) return;
		const targetIndex = edge === 'first' ? 0 : parent.children.length - 1;
		editor.moveChild(parentId, componentId, targetIndex);
		contextMenuOpen = false;
		contextTargetId = null;
		selectComponent(componentId);
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			contextMenuOpen = false;
			contextTargetId = null;
		}
		if (event.key === 'Control' && !isCtrlPressed) {
			isCtrlPressed = true;
			requestAnimationFrame(updateCtrlHover);
		}
	}

	function handleWindowKeyup(event: KeyboardEvent) {
		if (event.key === 'Control') {
			isCtrlPressed = false;
			clearCtrlHover();
		}
	}

	function handleWindowBlur() {
		isCtrlPressed = false;
		clearCtrlHover();
	}

	function handlePointerMove() {
		updateCtrlHover();
	}

	const definitions = pdfComponentTypeRegistry.selectAll();
	const selectedDefinition = $derived(
		selectedComponent ? pdfComponentTypeRegistry.get(selectedComponent.type) : undefined
	);
	const treeItems = $derived.by(() => {
		treeVersion;
		const result: { id: number; depth: number; type: string; name: string; repeating: boolean }[] =
			[];
		const visit = (id: number, depth: number) => {
			const component = editor.get(id);
			if (!component) return;
			const definition = pdfComponentTypeRegistry.get(component.type);
			result.push({
				id,
				depth,
				type: component.type,
				name: definition?.name ?? component.type,
				repeating: component.type === 'box' && !!component.props.repetition
			});
			component.children.forEach((childId) => visit(childId, depth + 1));
		};
		visit(pageId, 0);
		return result;
	});

	/** Returns the complete editor document as a nested, serializable tree. */
	export function submit() {
		type PdfDocumentNode = {
			type: string;
			props: Record<string, unknown>;
			variables: PdfEditorComponent['variables'];
			children: PdfDocumentNode[];
		};

		const serialize = (id: number): PdfDocumentNode => {
			const component = editor.get(id);
			if (!component) throw new Error(`PDF component not found: ${id}`);

			return {
				type: component.type,
				props: structuredClone(component.props),
				variables: structuredClone(component.variables ?? []),
				children: component.children.map(serialize)
			};
		};

		return serialize(pageId);
	}

	function refresh(id = selectedId) {
		selectedComponent = editor.get(id);
		treeVersion += 1;
	}

	function selectComponent(id: number) {
		selectedId = id;
		refresh(id);
	}

	function addPreset(type: string, props: Record<string, unknown>) {
		const id = editor.create(type, { ...props });
		const target =
			selectedComponent && pdfComponentTypeRegistry.get(selectedComponent.type)?.canHaveChildren
				? selectedComponent.id
				: pageId;
		editor.addChild(target, id);
		selectComponent(id);
	}

	function updateProperties(props: Record<string, unknown>) {
		if (!selectedComponent) return;
		editor.updateProps(selectedComponent.id, props);
		refresh(selectedComponent.id);
	}

	function moveComponent(
		componentId: number,
		targetId: number,
		position: 'inside' | 'before' | 'after'
	) {
		if (componentId === pageId) return;

		if (position === 'inside') {
			editor.moveComponent(componentId, targetId);
		} else {
			editor.moveComponentRelative(componentId, targetId, position);
		}

		selectComponent(componentId);
	}
</script>

<svelte:window
	onkeydown={handleWindowKeydown}
	onkeyup={handleWindowKeyup}
	onblur={handleWindowBlur}
/>

<ContextMenu.Root bind:open={contextMenuOpen}>
	<ContextMenu.Trigger class="contents" oncontextmenucapture={handleWorkspaceContextMenu}>
		<div
			bind:this={editorRoot}
			onpointermove={handlePointerMove}
			class="pdf-editor-root flex h-[calc(100vh-4rem)] min-h-[620px] flex-col overflow-hidden bg-background text-foreground"
			class:pdf-editor-ctrl-hover={isCtrlPressed}
		>
			<header class="flex items-center gap-1 border-b p-1">
				<DropdownMenu.Root>
					<DropdownMenu.Trigger class="inline-flex h-8 items-center gap-2 rounded-md px-2.5 text-xs font-medium hover:bg-muted">
						<File class="size-4" />
						<span>Fichier</span>
						<ChevronDown class="size-3.5 text-muted-foreground" />
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="start" class="w-52">
						<DropdownMenu.Item onSelect={() => void previewPdf()}>
							<Eye class="mr-2 size-4" />
							Aperçu PDF
					</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
				<div class="mx-1 h-5 w-px bg-border"></div>
				{#each $definitions.filter((definition) => definition.presets.length > 0) as definition (definition.type)}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger
							class="inline-flex h-full px-2 items-center gap-1.5 rounded-md py-0 text-xs font-medium hover:bg-muted"
						>
							<svelte:component this={definition.icon} class="size-4" />
							<span>{definition.name}</span>
							<ChevronDown class="size-3.5 text-muted-foreground" />
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="start" class="w-64">
							{#each definition.presets as preset}
								<DropdownMenu.Item onSelect={() => addPreset(definition.type, preset.props)}>
									<span class="flex min-w-0 flex-col gap-0.5">
										<span class="text-xs font-medium">{preset.name}</span>
										<span class="text-[10px] text-muted-foreground">{preset.description}</span>
									</span>
								</DropdownMenu.Item>
							{/each}
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{/each}
			</header>

			<div class="grid min-h-0 flex-1 grid-cols-[220px_minmax(0,1fr)_260px]">
				<aside class="min-h-0 overflow-y-auto border-r bg-muted/20 p-3">
					<section>
						<h2
							class="mb-2 px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
						>
							Structure
						</h2>
						<div class="space-y-0.5">
							{#each treeItems as item (item.id)}
								<button
									class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent"
									class:bg-accent={selectedId === item.id}
									data-pdf-layer-id={item.id}
									style:padding-left={`${8 + item.depth * 14}px`}
									onclick={() => selectComponent(item.id)}
								>
									<span class="w-3 text-center text-muted-foreground"
										>{item.type === 'page' ? '▤' : item.type === 'box' ? '□' : 'T'}</span
									>
									<span class="truncate">{item.name}</span>
									{#if item.repeating}
										<span
											class="size-1.5 rounded-full bg-pink-500"
											title="Répétition"
											aria-label="Répétition"
										></span>
									{/if}
									<span class="ml-auto text-[10px] text-muted-foreground">#{item.id}</span>
								</button>
							{/each}
						</div>
					</section>
				</aside>

				<main class="min-h-0 overflow-auto bg-muted/50 p-8">
					<div class="mx-auto w-full max-w-[794px]">
						<div class="mb-3 flex items-center justify-between text-xs text-muted-foreground">
							<span>Page A4 · Aperçu</span>
							<span>Sélection : {selectedDefinition?.name ?? '—'}</span>
						</div>
						<div class="mx-auto w-full bg-white shadow-xl">
							<PdfComponentRenderer
								componentId={pageId}
								{selectedId}
								onSelect={selectComponent}
								onMove={moveComponent}
								repository={editor}
							/>
						</div>
					</div>
				</main>

				<aside class="min-h-0 overflow-y-auto border-l bg-background">
					<h2 class="m-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						Propriétés
					</h2>
					{#if selectedComponent && selectedDefinition}
						<div
							class="sticky top-0 z-20 m-1 flex justify-between border-b bg-background px-2 py-2"
						>
							<div class="text-xs font-semibold">{selectedDefinition.name}</div>
							<div class="text-xs text-muted-foreground">#{selectedComponent.id}</div>
						</div>

						{#key selectedComponent.id}
							{#each selectedDefinition.editors as editorEntry, index (typeof editorEntry === 'string' ? editorEntry : index)}
								{@const isSharedMenu = typeof editorEntry === 'string'}
								{@const menuDefinition = isSharedMenu
									? pdfEditorMenuRegistry.get(editorEntry)
									: undefined}
								{@const EditorComponent = isSharedMenu ? menuDefinition?.component : editorEntry}
								{#if EditorComponent}
									<section>
										{#if menuDefinition}
											<div
												class="sticky top-[33px] z-10 flex items-center justify-between gap-2 border-b bg-muted px-4 py-3"
											>
												<div class="min-w-0">
													<h3 class="text-xs font-semibold">{menuDefinition.label}</h3>
													<p class="mt-0.5 text-[11px] text-muted-foreground">
														{menuDefinition.description}
													</p>
												</div>
												{#if menuDefinition.headerAction}
													<svelte:component
														this={menuDefinition.headerAction}
														componentId={selectedComponent.id}
														repository={editor}
														onUpdate={updateProperties}
													/>
												{/if}
											</div>
										{/if}
										<svelte:component
											this={EditorComponent}
											componentId={selectedComponent.id}
											repository={editor}
											onUpdate={updateProperties}
										/>
									</section>
								{/if}
							{/each}
						{/key}
					{:else}
						<p class="text-xs text-muted-foreground">
							Sélectionnez un composant dans la page ou l’arborescence.
						</p>
					{/if}
				</aside>
			</div>
		</div>
	</ContextMenu.Trigger>
	<ContextMenu.Content class="w-52">
		<ContextMenu.Item
			disabled={contextTargetId === null || contextTargetId === pageId}
			onSelect={() => contextTargetId !== null && duplicateComponent(contextTargetId)}
		>
			Dupliquer
		</ContextMenu.Item>
		<ContextMenu.Item
			variant="destructive"
			disabled={contextTargetId === null || contextTargetId === pageId}
			onSelect={() => contextTargetId !== null && removeComponent(contextTargetId)}
		>
			Supprimer
		</ContextMenu.Item>
		<ContextMenu.Separator />
		<ContextMenu.Item
			disabled={contextTargetId === null ||
				contextTargetId === pageId ||
				editor.findParentId(contextTargetId) === undefined ||
				editor.get(editor.findParentId(contextTargetId)!)?.children[0] === contextTargetId}
			onSelect={() => contextTargetId !== null && moveComponentToEdge(contextTargetId, 'first')}
		>
			Remonter en premier
		</ContextMenu.Item>
		<ContextMenu.Item
			disabled={contextTargetId === null ||
				contextTargetId === pageId ||
				editor.findParentId(contextTargetId) === undefined ||
				editor.get(editor.findParentId(contextTargetId)!)?.children.at(-1) === contextTargetId}
			onSelect={() => contextTargetId !== null && moveComponentToEdge(contextTargetId, 'last')}
		>
			Descendre en dernier
		</ContextMenu.Item>
	</ContextMenu.Content>
</ContextMenu.Root>

<style>
	:global(.pdf-component-node.pdf-editor-node-ctrl-parent) {
		outline: 1.5px solid var(--primary) !important;
		outline-offset: 2px;
		z-index: 3;
	}
</style>
