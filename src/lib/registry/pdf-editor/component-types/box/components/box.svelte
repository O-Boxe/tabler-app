<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps, children }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const direction = $derived(String(component?.props.direction ?? 'column'));
  const gap = $derived(Number(component?.props.gap ?? 8));
  const paddingBlockStart = $derived(Number(component?.props.paddingBlockStart ?? component?.props.padding ?? 0));
  const paddingBlockEnd = $derived(Number(component?.props.paddingBlockEnd ?? component?.props.padding ?? 0));
  const paddingInlineStart = $derived(Number(component?.props.paddingInlineStart ?? component?.props.padding ?? 0));
  const paddingInlineEnd = $derived(Number(component?.props.paddingInlineEnd ?? component?.props.padding ?? 0));
  const background = $derived(String(component?.props.background ?? 'transparent'));
  const alignItems = $derived(String(component?.props.alignItems ?? 'stretch'));
  const justifyContent = $derived(String(component?.props.justifyContent ?? 'flex-start'));
  const borderBlockStartWidth = $derived(Number(component?.props.borderBlockStartWidth ?? component?.props.borderWidth ?? 0));
  const borderBlockEndWidth = $derived(Number(component?.props.borderBlockEndWidth ?? component?.props.borderWidth ?? 0));
  const borderInlineStartWidth = $derived(Number(component?.props.borderInlineStartWidth ?? component?.props.borderWidth ?? 0));
  const borderInlineEndWidth = $derived(Number(component?.props.borderInlineEndWidth ?? component?.props.borderWidth ?? 0));
  const borderStyle = $derived(String(component?.props.borderStyle ?? 'solid'));
  const borderColor = $derived(String(component?.props.borderColor ?? '#d1d5db'));
  const borderStartStartRadius = $derived(Number(component?.props.borderStartStartRadius ?? component?.props.borderRadius ?? 0));
  const borderStartEndRadius = $derived(Number(component?.props.borderStartEndRadius ?? component?.props.borderRadius ?? 0));
  const borderEndStartRadius = $derived(Number(component?.props.borderEndStartRadius ?? component?.props.borderRadius ?? 0));
  const borderEndEndRadius = $derived(Number(component?.props.borderEndEndRadius ?? component?.props.borderRadius ?? 0));

  const parentId = $derived(repository.findParentId(id));
  const parentStore = $derived(parentId === undefined ? null : repository.select(parentId));
  const parent = $derived(parentStore ? $parentStore : undefined);
  const parentDirection = $derived(String(parent?.props.direction ?? 'column'));

  function dimensionValue(key: string): number {
    return Number(component?.props[key] ?? 0);
  }

  function dimensionUnit(key: string): string {
    return String(component?.props[`${key}Unit`] ?? 'px');
  }

  function dimension(key: string): string {
    const unit = dimensionUnit(key);
    if (unit === 'max-content') return 'max-content';

    const value = dimensionValue(key);
    if (value === 0) return 'auto';
    if (unit === 'fr') return 'auto';
    return `${value}${unit}`;
  }

  const width = $derived(dimension('width'));
  const height = $derived(dimension('height'));
  const minWidth = $derived(
    dimensionUnit('minWidth') === 'fr' ? '0px' : dimensionUnit('minWidth') === 'max-content' ? 'max-content' : dimensionValue('minWidth') === 0 ? '0px' : dimension('minWidth')
  );
  const maxWidth = $derived(
    dimensionUnit('maxWidth') === 'fr' ? 'none' : dimensionUnit('maxWidth') === 'max-content' ? 'max-content' : dimensionValue('maxWidth') === 0 ? 'none' : dimension('maxWidth')
  );
  const minHeight = $derived(
    dimensionUnit('minHeight') === 'fr' ? '0px' : dimensionUnit('minHeight') === 'max-content' ? 'max-content' : dimensionValue('minHeight') === 0 ? '0px' : dimension('minHeight')
  );
  const maxHeight = $derived(
    dimensionUnit('maxHeight') === 'fr' ? 'none' : dimensionUnit('maxHeight') === 'max-content' ? 'max-content' : dimensionValue('maxHeight') === 0 ? 'none' : dimension('maxHeight')
  );

  // A fraction is represented by flex-grow on the parent's main axis.
  const widthUsesFraction = $derived(dimensionValue('width') > 0 && dimensionUnit('width') === 'fr' && parentDirection === 'row');
  const heightUsesFraction = $derived(dimensionValue('height') > 0 && dimensionUnit('height') === 'fr' && parentDirection === 'column');
  const flexGrow = $derived(
    widthUsesFraction ? dimensionValue('width') : heightUsesFraction ? dimensionValue('height') : 0
  );
  const usesFraction = $derived(widthUsesFraction || heightUsesFraction);
</script>

{#if component}
  <div
    {...restProps}
    style:display="flex"
    style:box-sizing="border-box"
    style:width={width}
    style:height={height}
    style:min-width={minWidth}
    style:max-width={maxWidth}
    style:min-height={minHeight}
    style:max-height={maxHeight}
    style:flex-grow={flexGrow || undefined}
    style:flex-basis={usesFraction ? '0px' : undefined}
    style:flex-direction={direction}
    style:align-items={alignItems}
    style:justify-content={justifyContent}
    style:gap={`${gap}px`}
    style:padding-block-start={`${paddingBlockStart}px`}
    style:padding-block-end={`${paddingBlockEnd}px`}
    style:padding-inline-start={`${paddingInlineStart}px`}
    style:padding-inline-end={`${paddingInlineEnd}px`}
    style:background-color={background}
    style:border-block-start-width={`${borderBlockStartWidth}px`}
    style:border-block-end-width={`${borderBlockEndWidth}px`}
    style:border-inline-start-width={`${borderInlineStartWidth}px`}
    style:border-inline-end-width={`${borderInlineEndWidth}px`}
    style:border-style={borderStyle}
    style:border-color={borderColor}
    style:border-start-start-radius={`${borderStartStartRadius}px`}
    style:border-start-end-radius={`${borderStartEndRadius}px`}
    style:border-end-start-radius={`${borderEndStartRadius}px`}
    style:border-end-end-radius={`${borderEndEndRadius}px`}
  >
    {@render children?.()}
  </div>
{/if}
