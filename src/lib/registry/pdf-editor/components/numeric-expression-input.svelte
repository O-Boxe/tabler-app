<script lang="ts">
  import { Input } from '#lib/components/ui/input';

  type Props = {
    value: number;
    onValueChange: (value: number) => void;
    placeholder?: string;
    min?: number;
    max?: number;
    step?: number;
    class?: string;
    disabled?: boolean;
    onFocusChange?: (focused: boolean) => void;
  };

  let {
    value,
    onValueChange,
    placeholder = '0',
    min,
    max,
    step = 1,
    class: className,
    disabled = false,
    onFocusChange
  }: Props = $props();

  let draft = $state(formatValue(value));
  let focused = $state(false);
  let invalid = $state(false);

  const expressionPattern = /[+*/()]/;

  $effect(() => {
    if (!focused) draft = formatValue(value);
  });

  function formatValue(number: number): string {
    return Number.isFinite(number) ? String(number) : '0';
  }

  function clamp(number: number): number {
    return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, number));
  }

  function handleInput(next: string) {
    draft = next;
    invalid = false;

    // A plain numeric value is committed immediately. Expressions remain local
    // until the user confirms them with Enter or leaves the field.
    if (!expressionPattern.test(next)) {
      if (next.trim() === '' || next === '-' || next === '.' || next === '-.') return;
      const parsed = Number(next);
      if (Number.isFinite(parsed)) onValueChange(clamp(parsed));
      return;
    }
  }

  function commit() {
    const source = draft.trim();
    if (!source) {
      draft = formatValue(value);
      invalid = false;
      return;
    }

    const result = parseArithmeticExpression(source);
    if (result === null || !Number.isFinite(result)) {
      invalid = true;
      draft = formatValue(value);
      return;
    }

    const next = clamp(result);
    // Blurring an untouched field must not create a document update.
    if (next !== value) onValueChange(next);
    draft = formatValue(next);
    invalid = false;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
      (event.currentTarget as HTMLInputElement).blur();
    } else if (event.key === 'Escape') {
      draft = formatValue(value);
      invalid = false;
      (event.currentTarget as HTMLInputElement).blur();
    }
  }

  /**
   * Small recursive-descent parser. Supports decimal numbers, parentheses,
   * unary signs and the + - * / operators with standard precedence.
   * No dynamic evaluation is used.
   */
  function parseArithmeticExpression(input: string): number | null {
    let index = 0;

    const skipWhitespace = () => {
      while (/\s/.test(input[index] ?? '') && index < input.length) index++;
    };

    const parseExpression = (): number | null => {
      let result = parseTerm();
      if (result === null) return null;

      while (true) {
        skipWhitespace();
        const operator = input[index];
        if (operator !== '+' && operator !== '-') break;
        index++;
        const right = parseTerm();
        if (right === null) return null;
        result = operator === '+' ? result + right : result - right;
      }
      return result;
    };

    const parseTerm = (): number | null => {
      let result = parseUnary();
      if (result === null) return null;

      while (true) {
        skipWhitespace();
        const operator = input[index];
        if (operator !== '*' && operator !== '/') break;
        index++;
        const right = parseUnary();
        if (right === null || (operator === '/' && right === 0)) return null;
        result = operator === '*' ? result * right : result / right;
      }
      return result;
    };

    const parseUnary = (): number | null => {
      skipWhitespace();
      if (input[index] === '+') {
        index++;
        return parseUnary();
      }
      if (input[index] === '-') {
        index++;
        const value = parseUnary();
        return value === null ? null : -value;
      }
      return parsePrimary();
    };

    const parsePrimary = (): number | null => {
      skipWhitespace();

      if (input[index] === '(') {
        index++;
        const value = parseExpression();
        skipWhitespace();
        if (input[index] !== ')') return null;
        index++;
        return value;
      }

      const start = index;
      let hasDigit = false;
      while (/[0-9]/.test(input[index] ?? '') && index < input.length) {
        index++;
        hasDigit = true;
      }
      if (input[index] === '.') {
        index++;
        while (/[0-9]/.test(input[index] ?? '') && index < input.length) {
          index++;
          hasDigit = true;
        }
      }

      if (!hasDigit) return null;
      const value = Number(input.slice(start, index));
      return Number.isFinite(value) ? value : null;
    };

    const result = parseExpression();
    skipWhitespace();
    return result !== null && index === input.length ? result : null;
  }
</script>

<Input
  type="text"
  inputmode="decimal"
  {placeholder}
  {disabled}
  {step}
  value={draft}
  aria-invalid={invalid}
  class={`h-8 px-2 text-xs ${className ?? ""}`}
  onfocus={() => {
    focused = true;
    onFocusChange?.(true);
  }}
  oninput={(event) => handleInput(event.currentTarget.value)}
  onkeydown={handleKeydown}
  onblur={() => {
    focused = false;
    onFocusChange?.(false);
    commit();
  }}
/>
