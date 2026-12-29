import type { PdfComponentVariable, PdfEditorComponent, PdfIteration } from './pdf-editor-types';
import { pdfComponentTypeRegistry } from './pdf-component-type-registry';
import {
  pdfComponentsRegistry,
  createPdfComponentsRegistry
} from './pdf-components-registry';
import { remapVariableTokens } from './variables/variable-helpers';

function createStableId(): string {
  return crypto.randomUUID();
}

export function createPdfEditorRepository(
  components = createPdfComponentsRegistry()
) {
  let paddingPreviewId = $state<number | null>(null);
  let contextVersion = $state(0);
  let interactionsDisabled = $state(false);

  function disableInteractions() {
    interactionsDisabled = true;
  }

  function enableInteractions() {
    interactionsDisabled = false;
  }

  function areInteractionsEnabled(): boolean {
    return !interactionsDisabled;
  }

  function create(type: string, props: Record<string, unknown> = {}): number {
    if (!pdfComponentTypeRegistry.has(type)) {
      throw new Error(`Unknown PDF component type: ${type}`);
    }

    return components.create({
      type,
      props,
      variables: [],
      children: []
    });
  }


  type SerializedPdfNode = {
    type: string;
    props?: Record<string, unknown>;
    variables?: PdfComponentVariable[];
    children?: SerializedPdfNode[];
  };

  function loadDocument(node: SerializedPdfNode): number {
    // Svelte 5 wraps data held in $state with proxies; snapshot them before cloning.
    const props = structuredClone($state.snapshot(node.props ?? {}));
    const variables = structuredClone($state.snapshot(node.variables ?? []));
    const children = $state.snapshot(node.children ?? []);

    const id = create(node.type, props);
    updateVariables(id, variables);
    for (const child of children) {
      addChild(id, loadDocument(child));
    }
    return id;
  }

  function updateProps(id: number, props: Record<string, unknown>) {
    const component = components.get(id);
    if (!component) return;
    components.update(id, { props: { ...component.props, ...props } });
    contextVersion += 1;
  }

  function replaceProps(id: number, props: Record<string, unknown>) {
    const component = components.get(id);
    if (!component) return;
    components.update(id, { props: structuredClone($state.snapshot(props)) });
    contextVersion += 1;
  }

  function updateVariables(id: number, variables: PdfComponentVariable[]) {
    const component = components.get(id);
    if (!component) return;
    components.update(id, { variables: structuredClone($state.snapshot(variables)) });
    contextVersion += 1;
  }

  function addChild(parentId: number, childId: number, index?: number) {
    const parent = components.get(parentId);
    const child = components.get(childId);
    if (!parent) throw new Error(`PDF parent component not found: ${parentId}`);
    if (!child) throw new Error(`PDF child component not found: ${childId}`);
    if (!pdfComponentTypeRegistry.get(parent.type)?.canHaveChildren) {
      throw new Error(`PDF component type cannot contain children: ${parent.type}`);
    }
    if (parentId === childId) throw new Error('A component cannot be its own child.');
    if (parent.children.includes(childId)) return;

    const children = [...parent.children];
    children.splice(index ?? children.length, 0, childId);
    components.update(parentId, { children });
    contextVersion += 1;
  }

  function removeChild(parentId: number, childId: number) {
    const parent = components.get(parentId);
    if (!parent) return;
    components.update(parentId, { children: parent.children.filter(id => id !== childId) });
    contextVersion += 1;
  }

  function moveChild(parentId: number, childId: number, targetIndex: number) {
    const parent = components.get(parentId);
    if (!parent) return;
    const children = [...parent.children];
    const currentIndex = children.indexOf(childId);
    if (currentIndex < 0) return;
    children.splice(currentIndex, 1);
    children.splice(Math.max(0, Math.min(targetIndex, children.length)), 0, childId);
    components.update(parentId, { children });
    contextVersion += 1;
  }

  function findParentId(childId: number): number | undefined {
    return components.getAll().find(component => component.children.includes(childId))?.id;
  }

  function containsComponent(parentId: number, targetId: number): boolean {
    const parent = components.get(parentId);
    if (!parent) return false;
    if (parent.children.includes(targetId)) return true;
    return parent.children.some(childId => containsComponent(childId, targetId));
  }

  function moveComponent(componentId: number, targetParentId: number) {
    if (componentId === targetParentId || containsComponent(componentId, targetParentId)) return;
    const target = components.get(targetParentId);
    if (!target || !pdfComponentTypeRegistry.get(target.type)?.canHaveChildren) return;
    const currentParentId = findParentId(componentId);
    if (currentParentId === undefined || currentParentId === targetParentId) return;
    removeChild(currentParentId, componentId);
    addChild(targetParentId, componentId);
  }

  function moveComponentRelative(
    componentId: number,
    targetId: number,
    position: 'before' | 'after'
  ) {
    if (componentId === targetId || containsComponent(componentId, targetId)) return;

    const targetParentId = findParentId(targetId);
    const currentParentId = findParentId(componentId);
    if (targetParentId === undefined || currentParentId === undefined) return;

    const targetParent = components.get(targetParentId);
    if (!targetParent || !pdfComponentTypeRegistry.get(targetParent.type)?.canHaveChildren) return;

    removeChild(currentParentId, componentId);
    const updatedParent = components.get(targetParentId);
    if (!updatedParent) return;

    const targetIndex = updatedParent.children.indexOf(targetId);
    if (targetIndex < 0) return;

    addChild(targetParentId, componentId, targetIndex + (position === 'after' ? 1 : 0));
  }

  function removeTree(id: number) {
    const component = components.get(id);
    if (!component) return;
    component.children.forEach(removeTree);
    components.unregister(id);
  }

  function duplicateTree(id: number): number | undefined {
    const source = components.get(id);
    if (!source) return undefined;

    const variableIds = new Map<string, string>();
    const contextIds = new Map<string, string>();

    const collectIds = (componentId: number) => {
      const component = components.get(componentId);
      if (!component) return;

      for (const variable of component.variables ?? []) {
        variableIds.set(variable.id, createStableId());
      }

      const repetition = component.props.repetition as PdfIteration | undefined;
      if (repetition?.id) contextIds.set(repetition.id, createStableId());

      component.children.forEach(collectIds);
    };

    collectIds(id);

    const clone = (componentId: number): number | undefined => {
      const original = components.get(componentId);
      if (!original) return undefined;

      const props = structuredClone($state.snapshot(original.props));
      const repetition = props.repetition as PdfIteration | undefined;
      if (repetition?.id) {
        props.repetition = {
          ...repetition,
          id: contextIds.get(repetition.id)!,
          parentContextId: repetition.parentContextId
            ? contextIds.get(repetition.parentContextId) ?? repetition.parentContextId
            : null
        };
      }

      if (typeof props.content === 'string') {
        props.content = remapVariableTokens(props.content, variableIds);
      }

      if (Array.isArray(props.textSegments)) {
        props.textSegments = (props.textSegments as Array<{ type?: string; variableId?: string; content: string; [key: string]: unknown }>).map((segment) => ({
          ...segment,
          ...(segment.type === 'variable' && segment.variableId
            ? { variableId: variableIds.get(segment.variableId) ?? segment.variableId }
            : { content: remapVariableTokens(segment.content, variableIds) })
        }));
      }

      const duplicateId = create(original.type, props);
      const variables = (original.variables ?? []).map((variable) => ({
        ...structuredClone($state.snapshot(variable)),
        id: variableIds.get(variable.id) ?? createStableId(),
        contextId: variable.contextId
          ? contextIds.get(variable.contextId) ?? variable.contextId
          : null
      }));

      updateVariables(duplicateId, variables);

      for (const childId of original.children) {
        const duplicateChildId = clone(childId);
        if (duplicateChildId !== undefined) addChild(duplicateId, duplicateChildId);
      }

      return duplicateId;
    };

    return clone(id);
  }

  type ProjectionRecord = Record<string, unknown>;

  function getProjectionKey(name: string): string {
    const key = name.trim().toLowerCase()
      .normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!key) throw new Error('A repetition context must have a non-empty name.');
    return key;
  }

  /**
   * Builds the null-valued data shape required by this PDF's variables.
   * Repetition contexts become arrays, nested according to parentContextId.
   */
  function getExpectedProjection(): ProjectionRecord {
    const all = components.getAll();
    const variables = all.flatMap((component) => component.variables ?? []);
    const repetitions = all.flatMap((component) => {
      if (component.type !== 'box') return [];
      const repetition = component.props.repetition as PdfIteration | undefined;
      return repetition?.id ? [{ ...repetition, componentId: component.id }] : [];
    });

    const addVariables = (target: ProjectionRecord, contextId: string | null) => {
      for (const variable of variables.filter((item) => item.contextId === contextId)) {
        if (Object.prototype.hasOwnProperty.call(target, variable.name)) {
          throw new Error(`Duplicate PDF projection key: ${variable.name}`);
        }
        target[variable.name] = null;
      }
    };

    const addChildContexts = (target: ProjectionRecord, parentContextId: string | null) => {
      const children = repetitions.filter((item) => item.parentContextId === parentContextId);
      for (const context of children) {
        const key = getProjectionKey(context.contextName || 'element');
        if (Object.prototype.hasOwnProperty.call(target, key)) {
          throw new Error(`Duplicate PDF repetition key: ${key}`);
        }
        const item: ProjectionRecord = {};
        addVariables(item, context.id);
        addChildContexts(item, context.id);
        target[key] = [item];
      }
    };

    const projection: ProjectionRecord = {};
    addVariables(projection, null);
    addChildContexts(projection, null);
    return projection;
  }

  /**
   * Resolves the PDF template with a projection result and returns the exact
   * request body expected by POST /pdf.
   */
  type PdfProjectionDocumentNode = {
    type: string;
    props: Record<string, unknown>;
    variables: PdfComponentVariable[];
    children: PdfProjectionDocumentNode[];
  };

  function createPdfPayload(
    resolvedProjection: ProjectionRecord,
    options: { defaultEmptyValue?: string } = {}
  ): { document: PdfProjectionDocumentNode } {
    const defaultEmptyValue = options.defaultEmptyValue ?? '-';
    const roots = components.getAll().filter((component) => findParentId(component.id) === undefined);
    const root = roots.find((component) => component.type === 'page') ?? roots[0];
    if (!root) throw new Error('PDF document root not found.');

    const serialize = (id: number): PdfProjectionDocumentNode => {
      const component = components.get(id);
      if (!component) throw new Error(`PDF component not found: ${id}`);
      return {
        type: component.type,
        props: structuredClone(component.props),
        variables: structuredClone(component.variables ?? []),
        children: component.children.map(serialize)
      };
    };

    const expand = (
      node: SerializedPdfNode,
      scopes: Record<string, ProjectionRecord>
    ): PdfProjectionDocumentNode[] => {
      const repetition = node.type === 'box'
        ? node.props.repetition as PdfIteration | undefined
        : undefined;

      if (repetition?.id) {
        const source = repetition.parentContextId
          ? scopes[repetition.parentContextId]
          : resolvedProjection;
        const rows = source?.[getProjectionKey(repetition.contextName || 'element')];
        if (!Array.isArray(rows)) {
          throw new Error(`Missing array in PDF projection for "${repetition.contextName}".`);
        }

        return rows.map((rawRow) => {
          if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
            throw new Error(`Invalid row in PDF projection for "${repetition.contextName}".`);
          }
          const nextScopes = { ...scopes, [repetition.id]: rawRow as ProjectionRecord };
          return {
            ...node,
            props: Object.fromEntries(Object.entries(node.props).filter(([key]) => key !== 'repetition')),
            variables: node.variables ?? [],
            children: node.children.flatMap((child) => expand(child, nextScopes))
          };
        });
      }

      const props = { ...node.props };
      if (Array.isArray(props.textSegments)) {
        const variables = node.variables ?? [];
        props.textSegments = props.textSegments.map((rawSegment) => {
          if (!rawSegment || typeof rawSegment !== 'object') return rawSegment;
          const segment = rawSegment as Record<string, unknown>;
          if (segment.type !== 'variable' || typeof segment.variableId !== 'string') return segment;
          const variable = variables.find((item) => item.id === segment.variableId);
          if (!variable) return segment;
          const value = variable.contextId
            ? scopes[variable.contextId]?.[variable.name]
            : resolvedProjection[variable.name];
          return {
            ...segment,
            content: value === undefined || value === null || value === ''
              ? defaultEmptyValue
              : String(value)
          };
        });
        props.content = (props.textSegments as Array<{ content?: unknown }>)
          .map((segment) => String(segment?.content ?? '')).join('');
      }

      return [{
        ...node,
        props,
        children: node.children.flatMap((child) => expand(child, scopes))
      }];
    };

    const document = expand(serialize(root.id), {})[0];
    if (!document) throw new Error('Unable to build the PDF document.');
    return { document };
  }

  return {
    ...components,
    get paddingPreviewId() { return paddingPreviewId; },
    get contextVersion() { return contextVersion; },
    setPaddingPreview(id: number | null) { paddingPreviewId = id; },
    disableInteractions,
    enableInteractions,
    areInteractionsEnabled,
    create,
    loadDocument,
    updateProps,
    replaceProps,
    updateVariables,
    addChild,
    removeChild,
    moveChild,
    findParentId,
    moveComponent,
    moveComponentRelative,
    removeTree,
    duplicateTree,
    getExpectedProjection,
    createPdfPayload
  };
}

export type PdfEditorRepository = ReturnType<typeof createPdfEditorRepository>;

export const pdfEditorRepository = createPdfEditorRepository(pdfComponentsRegistry);
