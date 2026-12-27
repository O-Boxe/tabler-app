import type { PdfComponentVariable } from '../pdf-editor-types';

const VARIABLE_TOKEN_PATTERN = /\{\{([\w-]+)\}\}/g;

/** Converts stable variable references into readable placeholders in the editor preview. */
export function renderVariablePreview(
  content: string,
  variables: PdfComponentVariable[]
): string {
  const variablesById = new Map(variables.map((variable) => [variable.id, variable]));

  return content.replace(VARIABLE_TOKEN_PATTERN, (token, id: string) => {
    const variable = variablesById.get(id);
    return variable ? `{{${variable.name}}}` : token;
  });
}

/** Rewrites variable tokens when a component subtree is duplicated. */
export function remapVariableTokens(
  content: string,
  idMap: Map<string, string>
): string {
  return content.replace(VARIABLE_TOKEN_PATTERN, (token, id: string) => {
    const nextId = idMap.get(id);
    return nextId ? `{{${nextId}}}` : token;
  });
}
