<script lang="ts">
	import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
	import { pdfEditorMenuRegistry } from '../pdf-editor-menu-registry';
	import { createPdfEditorRepository } from '../pdf-editor-repository.svelte';
	import type { PdfEditorComponent } from '../pdf-editor-types';
	import PdfComponentRenderer from './pdf-component-renderer.svelte';
	import * as ContextMenu from '#lib/components/ui/context-menu';
	import * as AlertDialog from '#lib/components/ui/alert-dialog';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu';
	import * as Tabs from '#lib/components/ui/tabs';
	import * as ButtonGroup from '#lib/components/ui/button-group';
	import * as HoverCard from '#lib/components/ui/hover-card';
	import * as Tooltip from '#lib/components/ui/tooltip';
	import VariableStructure from '../variables/variable-structure.svelte';
	import VariableInjectionDialog from '../variables/variable-injection-dialog.svelte';
	import type { PdfVariableStructureItem } from '../variables/variable-structure.svelte';
	import type { PdfVariableInjectionField, PdfVariableRepeatRows, PdfVariableRepeatRow } from '../variables/variable-injection-form.svelte';
	import type { PdfVariableRepeatContext } from '../variables/variable-injection-context.svelte';
	import { ChevronDown, Eye, File, Layers3, Variable, Database, ArrowLeft, CircleAlert, Check, CheckCheck, RotateCcw, LoaderCircle } from '@lucide/svelte';
	import { post, put } from '#lib/api.js';
	import { beforeNavigate, goto } from '$app/navigation';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { toast } from 'svelte-sonner';
	
	type SerializedPdfNode = { type: string; props?: Record<string, unknown>; variables?: PdfEditorComponent['variables']; children?: SerializedPdfNode[] };
	type Props = { documentId?: string; initialDocument?: SerializedPdfNode; initialName?: string };
	let { documentId, initialDocument, initialName = 'Document sans titre' }: Props = $props();
	let currentDocumentId = $state(documentId);
	let documentName = $state(initialName);
	let savingDocument = $state(false);
	const editor = createPdfEditorRepository();
	const pageId = initialDocument
		? editor.loadDocument(initialDocument)
		: editor.create('page', { format: 'A4', orientation: 'portrait', padding: 40 });

	let selectedId = $state<number>(pageId);
	let selectedComponent = $state<PdfEditorComponent | undefined>(editor.get(pageId));
	let treeVersion = $state(0);
	let isCtrlPressed = $state(false);
	let editorRoot: HTMLDivElement;
	let contextMenuOpen = $state(false);
	let contextTargetId = $state<number | null>(null);
	let leftPanelTab = $state('layers');
	let injectionDialogOpen = $state(false);
	let injectionValues = $state<Record<string, string>>({});
	let injectionRepeatRows = $state<PdfVariableRepeatRows>({});
	let initialDocumentSnapshot = $state('');
	let comparisonSnapshot = $state('');
	let originalDocumentSnapshot = $state<SerializedPdfNode | null>(null);
	let originalDocumentName = $state(initialName);
	let unsavedDialogOpen = $state(false);
	let restoreDialogOpen = $state(false);
	let pendingNavigationUrl = $state<string | null>(null);
	let bypassUnsavedNavigationGuard = false;
	const hasUnsavedChanges = $derived(comparisonSnapshot !== initialDocumentSnapshot);

	async function openPdfPreview(document: ReturnType<typeof submit>) {
		const previewWindow = window.open('about:blank', '_blank');
		if (!previewWindow) {
			toast.error('Le navigateur a bloqué la fenêtre d’aperçu PDF.');
			return;
		}
		previewWindow.opener = null;
		try {
			const blob = await post('/pdf', { document }, { responseType: 'blob' });
			const pdfBlob = blob instanceof Blob ? blob : new Blob([blob], { type: 'application/pdf' });
			const url = URL.createObjectURL(pdfBlob);
			previewWindow.location.href = url;
			window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
		} catch (error) {
			previewWindow.close();
			console.error('PDF preview generation failed:', error);
			toast.error(error instanceof Error ? error.message : 'Impossible de générer l’aperçu PDF.');
		}
	}

	function previewPdf() {
		void openPdfPreview(submit());
	}

	async function saveDocument() {
		if (!documentName.trim()) {
			toast.error('Le nom du document est obligatoire.');
			return;
		}
		savingDocument = true;
		try {
			const payload = { name: documentName.trim(), content: submit() };
			const saved = currentDocumentId
				? await put(`/pdf/documents/${currentDocumentId}`, payload)
				: await post('/pdf/documents', payload);
			currentDocumentId = saved.uuid;
			documentName = saved.name;
			initialDocumentSnapshot = stableStringify({ name: payload.name, content: payload.content });
			originalDocumentSnapshot = structuredClone(payload.content);
			originalDocumentName = payload.name;
			comparisonSnapshot = getDocumentSnapshot();
			toast.success('Document enregistré');
			if (!documentId) await goto(`/workspace/pdf/${saved.uuid}`, { replaceState: true });
		} catch (error: any) {
			toast.error('Impossible d’enregistrer le document.', {
				description: error?.response?.data?.error ?? error?.message ?? 'Une erreur est survenue.'
			});
		} finally {
			savingDocument = false;
		}
	}

	function openInjectionDialog() {
		injectionValues = {};
		injectionRepeatRows = {};
		for (const context of injectionContexts) {
			if (!context.parentContextId) injectionRepeatRows[context.id] = [{ values: {}, children: {} }];
		}
		injectionDialogOpen = true;
	}

	function previewPdfWithData() {
		const document = submit();
		type DocumentNode = typeof document;
		type ActiveRows = Record<string, Record<string, string>>;

		const injectNode = (node: DocumentNode, activeRows: ActiveRows): DocumentNode[] => {
			const repetition = node.type === 'box'
				? node.props.repetition as { id?: string; parentContextId?: string | null } | undefined
				: undefined;

			if (repetition?.id) {
				const rows = resolveRowsForContext(repetition.id, activeRows);
				return rows.map((row) => ({
					...node,
					props: Object.fromEntries(Object.entries(node.props).filter(([key]) => key !== 'repetition')),
					children: node.children.flatMap((child) =>
						injectNode(child, {
							...activeRows,
							[repetition.id!]: row.values,
							[`__children:${repetition.id}`]: row.children as unknown as Record<string, string>
						})
					)
				}));
			}

			const props = { ...node.props };
			if (Array.isArray(props.textSegments)) {
				const variables = node.variables ?? [];
				props.textSegments = props.textSegments.map((raw) => {
					if (!raw || typeof raw !== 'object') return raw;
					const segment = raw as Record<string, unknown>;
					if (segment.type !== 'variable' || typeof segment.variableId !== 'string') return segment;
					const variable = variables.find((item) => item.id === segment.variableId);
					const contextId = variable?.contextId;
					const value = contextId
						? activeRows[contextId]?.[segment.variableId]
						: injectionValues[segment.variableId];
					return value === undefined ? segment : { ...segment, content: value };
				});
			}
			return [{
				...node,
				props,
				children: node.children.flatMap((child) => injectNode(child, activeRows))
			}];
		};

		const resolveRowsForContext = (contextId: string, activeRows: ActiveRows): PdfVariableRepeatRow[] => {
			const context = injectionContexts.find((item) => item.id === contextId);
			if (!context) return [];
			if (!context.parentContextId) return injectionRepeatRows[contextId] ?? [];
			const children = activeRows[`__children:${context.parentContextId}`] as unknown as Record<string, PdfVariableRepeatRow[]> | undefined;
			return children?.[contextId] ?? [];
		};


		const expandedDocument = injectNode(document, {})[0] ?? document;
		void openPdfPreview(expandedDocument);
		injectionDialogOpen = false;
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
	const variableItems = $derived.by(() => {
		treeVersion;
		editor.contextVersion;
		const items: PdfVariableStructureItem[] = [];
		const contextNames = new Map<string, string>();
		const visitContexts = (id: number) => {
			const component = editor.get(id);
			if (!component) return;
			if (component.type === 'box') {
				const repetition = component.props.repetition as { id?: string; contextName?: string } | undefined;
				if (repetition?.id) contextNames.set(repetition.id, repetition.contextName || 'Répétition sans nom');
			}
			component.children.forEach(visitContexts);
		};
		visitContexts(pageId);
		const visitVariables = (id: number) => {
			const component = editor.get(id);
			if (!component) return;
			const name = pdfComponentTypeRegistry.get(component.type)?.name ?? component.type;
			for (const variable of component.variables ?? []) items.push({
				variable, componentId: id, componentName: name,
				contextName: variable.contextId ? contextNames.get(variable.contextId) ?? 'Contexte de répétition' : 'Données globales'
			});
			component.children.forEach(visitVariables);
		};
		visitVariables(pageId);
		return items;
	});
	const injectionContexts = $derived.by(() => {
		treeVersion;
		const contexts: PdfVariableRepeatContext[] = [];
		const visit = (id: number) => {
			const component = editor.get(id);
			if (!component) return;
			if (component.type === 'box') {
				const repetition = component.props.repetition as { id?: string; contextName?: string; parentContextId?: string | null } | undefined;
				if (repetition?.id) contexts.push({
					id: repetition.id,
					name: repetition.contextName || 'Répétition sans nom',
					parentContextId: repetition.parentContextId ?? null,
					componentId: component.id
				});
			}
			component.children.forEach(visit);
		};
		visit(pageId);
		return contexts;
	});
	const injectionFields = $derived.by(() => {
		const unique = new Map<string, PdfVariableInjectionField>();
		for (const item of variableItems) if (!unique.has(item.variable.id)) unique.set(item.variable.id, {
			variable: item.variable, componentName: item.componentName, contextName: item.contextName
		});
		return [...unique.values()];
	});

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

	/** Serializes objects with recursively sorted keys for stable comparisons. */
	function stableStringify(value: unknown): string {
		const sortKeys = (current: unknown): unknown => {
			if (Array.isArray(current)) return current.map(sortKeys);
			if (current !== null && typeof current === 'object') {
				return Object.fromEntries(
					Object.entries(current)
						.sort(([a], [b]) => a.localeCompare(b))
						.map(([key, entry]) => [key, sortKeys(entry)])
				);
			}
			return current;
		};

		return JSON.stringify(sortKeys(value));
	}

	function getDocumentSnapshot() {
		return stableStringify({ name: documentName.trim(), content: submit() });
	}

	// Build the comparison snapshot only after editing has paused briefly.
	$effect(() => {
		treeVersion;
		documentName;
		const timeout = window.setTimeout(() => {
			comparisonSnapshot = getDocumentSnapshot();
		}, 450);
		return () => window.clearTimeout(timeout);
	});

	function handleBeforeUnload(event: BeforeUnloadEvent) {
		if (getDocumentSnapshot() === initialDocumentSnapshot) return;
		event.preventDefault();
		event.returnValue = '';
	}

	beforeNavigate(({ cancel, to }) => {
		if (bypassUnsavedNavigationGuard || getDocumentSnapshot() === initialDocumentSnapshot) return;
		// External navigations and tab closing remain protected by the browser's native beforeunload prompt.
		if (!to?.url) return;

		cancel();
		pendingNavigationUrl = to.url.href;
		unsavedDialogOpen = true;
	});

	function leaveWithoutSaving() {
		if (!pendingNavigationUrl) return;
		const destination = pendingNavigationUrl;
		pendingNavigationUrl = null;
		unsavedDialogOpen = false;
		bypassUnsavedNavigationGuard = true;
		void goto(destination).finally(() => {
			bypassUnsavedNavigationGuard = false;
		});
	}

	function restoreOriginalDocument() {
		if (!originalDocumentSnapshot) return;

		const root = editor.get(pageId);
		if (!root) return;

		for (const childId of [...root.children]) {
			editor.removeChild(pageId, childId);
			editor.removeTree(childId);
		}

		editor.replaceProps(pageId, originalDocumentSnapshot.props ?? {});
		editor.updateVariables(pageId, originalDocumentSnapshot.variables ?? []);

		for (const child of originalDocumentSnapshot.children ?? []) {
			editor.addChild(pageId, editor.loadDocument(child));
		}

		documentName = originalDocumentName;
		selectComponent(pageId);
		initialDocumentSnapshot = getDocumentSnapshot();
		comparisonSnapshot = initialDocumentSnapshot;
		toast.success('Version enregistrée restaurée');
	}

	initialDocumentSnapshot = getDocumentSnapshot();
	comparisonSnapshot = initialDocumentSnapshot;
	originalDocumentSnapshot = structuredClone(submit());
	originalDocumentName = documentName;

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
	onbeforeunload={handleBeforeUnload}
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
			<header class="flex h-11 shrink-0 items-center justify-between gap-2 border-b bg-background px-2">
				<div class="flex min-w-0 flex-1 items-center gap-1">
					<Button variant="ghost" size="icon" class="size-8 shrink-0" onclick={() => void goto('/workspace/pdf')} aria-label="Retour aux documents">
						<ArrowLeft class="size-4" />
					</Button>
					<DropdownMenu.Root>
						<DropdownMenu.Trigger class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors hover:bg-muted">
							<File class="size-3.5" />Fichier<ChevronDown class="size-3 text-muted-foreground" />
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="start" class="w-72 p-0">
							<div class="space-y-2 border-b p-3">
								<div class="text-xs font-semibold">Document</div>
								<label for="pdf-document-name" class="text-xs text-muted-foreground">Nom du document</label>
								<Input id="pdf-document-name" class="h-8" bind:value={documentName} placeholder="Nom du document" />
							</div>
							<div class="p-1">
								<DropdownMenu.Item onSelect={() => previewPdf()}><Eye class="mr-2 size-4" />Aperçu PDF</DropdownMenu.Item>
								<DropdownMenu.Item onSelect={openInjectionDialog}><Database class="mr-2 size-4" />Aperçu PDF avec données</DropdownMenu.Item>
							</div>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
					<div class="mx-1 h-5 w-px shrink-0 bg-border"></div>
					<div class="flex min-w-0 items-center gap-0.5 overflow-x-auto">
						{#each $definitions.filter((definition) => definition.presets.length > 0) as definition (definition.type)}
							<DropdownMenu.Root>
								<DropdownMenu.Trigger class="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors hover:bg-muted">
									<svelte:component this={definition.icon} class="size-3.5" />
									<span>{definition.name}</span>
									<ChevronDown class="size-3 text-muted-foreground" />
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
					</div>
				</div>
				<div class="flex shrink-0 items-center gap-1.5">
					{#if hasUnsavedChanges}
						<ButtonGroup.Root>
							<HoverCard.Root openDelay={150} closeDelay={100}>
								<HoverCard.Trigger>
                                    <Button size="sm" class="inline-flex items-center gap-1.5 rounded-md rounded-tr-none! rounded-br-none! bg-amber-500/10 px-2 font-medium text-amber-700 transition-colors hover:bg-amber-500/15 dark:text-amber-400">
                                        <CircleAlert class="size-3.5" />
                                        <span>Non enregistré</span>
                                    </Button>
								</HoverCard.Trigger>
								<HoverCard.Content align="end" sideOffset={8} class="z-50 w-80 rounded-lg border bg-popover p-4 text-popover-foreground shadow-md">
									<div class="flex items-start gap-2.5">
										<CircleAlert class="mt-0.5 size-4 shrink-0 text-amber-600" />
										<div class="space-y-1">
											<p class="text-sm font-medium">Modifications non enregistrées</p>
											<p class="text-xs leading-relaxed text-muted-foreground">Les changements effectués dans cet éditeur ne sont pas encore enregistrés. Si vous quittez ou fermez la page, ils risquent d’être perdus.</p>
										</div>
									</div>
									<div class="mt-3 border-t pt-3">
										<Button variant="destructive" size="sm" class="w-full gap-2" onclick={() => { restoreDialogOpen = true; }}>
											<RotateCcw class="size-3.5" />
											Restaurer la version enregistrée
										</Button>
									</div>
								</HoverCard.Content>
							</HoverCard.Root>
							<Tooltip.Root>
								<Tooltip.Trigger>
									<Button variant="secondary" size="icon-sm" class="bg-green-100 hover:bg-green-500 text-green-500 hover:text-white" onclick={saveDocument} disabled={savingDocument} aria-label="Enregistrer les modifications">
										{#if savingDocument}<LoaderCircle class="size-4 animate-spin" />{:else}<CheckCheck class="size-4" />{/if}
									</Button>
								</Tooltip.Trigger>
								<Tooltip.Content>Enregistrer les modifications</Tooltip.Content>
							</Tooltip.Root>
						</ButtonGroup.Root>
					{:else}
						<div class="flex h-8 items-center gap-1.5 px-2 text-[11px] text-muted-foreground">
							<Check class="size-3.5 text-emerald-600" />
							<span class="hidden sm:inline">Enregistré</span>
						</div>
					{/if}
				</div>
			</header>

			<div class="grid min-h-0 flex-1 grid-cols-[220px_minmax(0,1fr)_260px]">
				<aside class="min-h-0 overflow-y-auto border-r bg-muted/20 p-3">
					<Tabs.Root bind:value={leftPanelTab} class="flex min-h-full flex-col gap-3">
						<Tabs.List class="grid w-full grid-cols-2">
							<Tabs.Trigger value="layers" class="gap-1.5 text-xs"><Layers3 class="size-3.5" />Calques</Tabs.Trigger>
							<Tabs.Trigger value="variables" class="gap-1.5 text-xs"><Variable class="size-3.5" />Variables</Tabs.Trigger>
						</Tabs.List>
						<Tabs.Content value="layers" class="mt-0">
							<div class="space-y-0.5">
								{#each treeItems as item (item.id)}
									<button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" class:bg-accent={selectedId === item.id} data-pdf-layer-id={item.id} style:padding-left={`${8 + item.depth * 14}px`} onclick={() => selectComponent(item.id)}>
										<span class="w-3 text-center text-muted-foreground">{item.type === 'page' ? '▤' : item.type === 'box' ? '□' : 'T'}</span>
										<span class="truncate">{item.name}</span>
										{#if item.repeating}<span class="size-1.5 rounded-full bg-pink-500" title="Répétition" aria-label="Répétition"></span>{/if}
										<span class="ml-auto text-[10px] text-muted-foreground">#{item.id}</span>
									</button>
								{/each}
							</div>
						</Tabs.Content>
						<Tabs.Content value="variables" class="mt-0">
							<VariableStructure items={variableItems} contexts={injectionContexts} onSelect={(id) => { selectComponent(id); leftPanelTab = 'layers'; }} />
						</Tabs.Content>
					</Tabs.Root>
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
							class="sticky top-0 z-20 m-1 flex justify-between bg-background px-2 py-2"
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
												class="sticky top-[32px] z-10 flex items-center justify-between gap-2 border-b bg-muted px-4 py-3"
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

<VariableInjectionDialog bind:open={injectionDialogOpen} fields={injectionFields} contexts={injectionContexts} bind:values={injectionValues} bind:repeatRows={injectionRepeatRows} onGenerate={previewPdfWithData} />

<AlertDialog.Root bind:open={unsavedDialogOpen}>
	<AlertDialog.Content class="sm:max-w-md">
		<AlertDialog.Header class="gap-2">
			<AlertDialog.Title class="flex items-center gap-2">
				<CircleAlert class="size-5 shrink-0 text-red-600" />
				Modifications non enregistrées
			</AlertDialog.Title>
			<AlertDialog.Description>
				Vous avez apporté des modifications à ce document qui n’ont pas été enregistrées.
				Si vous quittez maintenant, elles seront définitivement perdues.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel onclick={() => { pendingNavigationUrl = null; }}>
				Continuer l’édition
			</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={leaveWithoutSaving}>
				Quitter sans enregistrer
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root bind:open={restoreDialogOpen}>
	<AlertDialog.Content class="sm:max-w-md">
		<AlertDialog.Header>
			<AlertDialog.Title class="flex items-center gap-2">
				<RotateCcw class="size-5 shrink-0 text-destructive" />
				Restaurer la version enregistrée ?
			</AlertDialog.Title>
			<AlertDialog.Description>
				Toutes les modifications effectuées depuis le dernier enregistrement seront supprimées. Cette action ne peut pas être annulée.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={restoreOriginalDocument}>
				Restaurer
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<style>
	:global(.pdf-component-node.pdf-editor-node-ctrl-parent) {
		outline: 1.5px solid var(--primary) !important;
		outline-offset: 2px;
		z-index: 3;
	}
	:global(.pdf-component-node.pdf-editor-node-ctrl-parent.pdf-editor-node-repeating) {
		outline: 1.5px solid var(--primary) !important;
		outline-offset: 0px;
		box-shadow: 
            0 0 0 1.5px transparent,
            0 0 0 2px #ec489a63
        ;
		z-index: 3;
	}
</style>
