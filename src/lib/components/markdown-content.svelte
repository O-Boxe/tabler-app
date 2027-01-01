<script lang="ts">
	let { content = '', openTable = (_id: string) => {}, openRecord = (_tableId: string, _recordId: string) => {} }: { content: string; openTable?: (id: string) => void; openRecord?: (tableId: string, recordId: string) => void } = $props();

	function escapeHtml(value: string): string {
		return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
	}

	function inlineMarkdown(value: string): string {
		const code: string[] = [];
		let html = escapeHtml(value).replace(/`([^`]+)`/g, (_match, text: string) => {
			const index = code.push(text) - 1;
			return `@@INLINE_CODE_${index}@@`;
		});
		html = html
			.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
			.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
			.replace(/__(.+?)__/g, '<strong>$1</strong>')
			.replace(/~~(.+?)~~/g, '<del>$1</del>')
			.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
			.replace(/(^|_)_([^_\n]+)_(?=$|_)/g, '$1<em>$2</em>')
			.replace(/  \n/g, '<br>');
		html = html.replace(/\[\[tabler:(table|record):([^|\]]+)\|([^\]]+)\]\]/g, (_match, kind: string, ids: string, label: string) => {
			const parts = kind === 'record' ? ids.split(':') : [ids];
			if (!parts[0] || (kind === 'record' && !parts[1])) return _match;
			const tableId = escapeHtml(parts[0]);
			const recordAttr = kind === 'record' ? ' data-record-id="' + escapeHtml(parts[1]) + '"' : '';
			const safeLabel = escapeHtml(label);
			const kindLabel = kind === 'record' ? 'Enregistrement' : 'Table';
			const identity = kind === 'record' ? 'ID : ' + escapeHtml(parts[1]) : 'UUID : ' + tableId;
			return '<span class="tabler-citation" data-kind="' + kind + '" data-table-uuid="' + tableId + '"' + recordAttr + '><button type="button" class="tabler-citation-trigger">' + safeLabel + '</button><span class="tabler-citation-preview"><span class="tabler-citation-kind">' + kindLabel + '</span><strong>' + safeLabel + '</strong><span class="tabler-citation-id">' + identity + '</span><span class="tabler-citation-hint">Cliquer pour ouvrir</span></span></span>';
		});
		return html.replace(/@@INLINE_CODE_(\d+)@@/g, (_match, index: string) => `<code>${code[Number(index)]}</code>`);
	}

	function handleCitationClick(event: MouseEvent) {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const button = target.closest('.tabler-citation-trigger');
		const citation = button?.closest<HTMLElement>('.tabler-citation');
		if (!citation?.dataset.tableUuid) return;
		if (citation.dataset.kind === 'record' && citation.dataset.recordId) openRecord(citation.dataset.tableUuid, citation.dataset.recordId);
		else if (citation.dataset.kind === 'table') openTable(citation.dataset.tableUuid);
	}

	function isTableRow(line: string): boolean {
		return line.trim().startsWith('|') && line.trim().endsWith('|');
	}

	function renderMarkdown(source: string): string {
		const lines = source.replace(/\r\n?/g, '\n').split('\n');
		const output: string[] = [];
		let paragraph: string[] = [];
		let listType: 'ul' | 'ol' | null = null;
		let quote: string[] = [];
		let codeLines: string[] | null = null;
		let codeLanguage = '';

		const flushParagraph = () => {
			if (paragraph.length) {
				output.push(`<p>${paragraph.map(inlineMarkdown).join('<br>')}</p>`);
				paragraph = [];
			}
		};
		const flushList = () => {
			if (listType) { output.push(`</${listType}>`); listType = null; }
		};
		const flushQuote = () => {
			if (quote.length) {
				output.push(`<blockquote>${renderMarkdown(quote.join('\n'))}</blockquote>`);
				quote = [];
			}
		};
		const flushCode = () => {
			if (codeLines !== null) {
				const language = codeLanguage ? `<span class="code-language">${escapeHtml(codeLanguage)}</span>` : '';
				output.push(`<div class="code-block">${language}<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre></div>`);
				codeLines = null;
				codeLanguage = '';
			}
		};

		for (let index = 0; index < lines.length; index++) {
			const line = lines[index];
			const trimmed = line.trim();

			if (codeLines !== null) {
				if (/^\`\`\`/.test(trimmed)) flushCode();
				else codeLines.push(line);
				continue;
			}
			const fence = trimmed.match(/^\`\`\`([\w+-]*)/);
			if (fence) {
				flushParagraph(); flushList(); flushQuote();
				codeLines = []; codeLanguage = fence[1] ?? '';
				continue;
			}
			if (!trimmed) { flushParagraph(); flushList(); flushQuote(); continue; }

			if (isTableRow(line) && index + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[index + 1])) {
				flushParagraph(); flushList(); flushQuote();
				const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
				const headers = cells(line);
				index += 1;
				const rows: string[][] = [];
				while (index + 1 < lines.length && isTableRow(lines[index + 1])) rows.push(cells(lines[++index]));
				output.push(`<div class="table-wrap"><table><thead><tr>${headers.map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${headers.map((_cell, cellIndex) => `<td>${inlineMarkdown(row[cellIndex] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
				continue;
			}

			const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
			if (heading) {
				flushParagraph(); flushList(); flushQuote();
				const level = heading[1].length;
				output.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
				continue;
			}
			if (/^(---+|\*\*\*+|___+)$/.test(trimmed)) {
				flushParagraph(); flushList(); flushQuote(); output.push('<hr>'); continue;
			}
			if (trimmed.startsWith('>')) {
				flushParagraph(); flushList();
				quote.push(trimmed.replace(/^>\s?/, ''));
				continue;
			}
			flushQuote();
			const unordered = trimmed.match(/^[-*+]\s+(.+)$/);
			const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/);
			if (unordered || ordered) {
				flushParagraph();
				const nextType = unordered ? 'ul' : 'ol';
				if (listType !== nextType) { flushList(); listType = nextType; output.push(`<${listType}>`); }
				output.push(`<li>${inlineMarkdown((unordered ?? ordered)![1])}</li>`);
				continue;
			}
			flushList();
			paragraph.push(trimmed);
		}
		flushParagraph(); flushList(); flushQuote(); flushCode();
		return output.join('');
	}

	let html = $derived(renderMarkdown(content));
</script>

<div class="markdown-content" onclick={handleCitationClick}>{@html html}</div>

<style>
	.markdown-content { min-width: 0; overflow-wrap: anywhere; line-height: 1.75; }
	.markdown-content :global(.tabler-citation) { position: relative; display: inline; white-space: nowrap; }
	.markdown-content :global(.tabler-citation-trigger) { display: inline-flex; border: 1px solid hsl(var(--border)); border-radius: .35rem; background: hsl(var(--muted) / .55); padding: .05rem .38rem; color: hsl(var(--primary)); font-size: .88em; font-weight: 550; cursor: pointer; }
	.markdown-content :global(.tabler-citation-preview) { position: absolute; z-index: 40; left: 0; bottom: calc(100% + .45rem); display: none; width: 16rem; white-space: normal; border: 1px solid hsl(var(--border)); border-radius: .65rem; background: hsl(var(--popover)) !important; padding: .75rem; color: hsl(var(--popover-foreground)); box-shadow: 0 8px 24px hsl(0 0% 0% / .18); line-height: 1.4; opacity: 1; isolation: isolate; backdrop-filter: none; }
	.markdown-content :global(.tabler-citation:hover .tabler-citation-preview), .markdown-content :global(.tabler-citation:focus-within .tabler-citation-preview) { display: grid; gap: .3rem; }
	.markdown-content :global(.tabler-citation-kind), .markdown-content :global(.tabler-citation-hint), .markdown-content :global(.tabler-citation-id) { color: hsl(var(--muted-foreground)); font-size: .72rem; }
	.markdown-content :global(.tabler-citation-id) { overflow-wrap: anywhere; font-family: monospace; }
	.markdown-content :global(p) { margin: 0.65rem 0; }
	.markdown-content :global(p:first-child) { margin-top: 0; }
	.markdown-content :global(p:last-child) { margin-bottom: 0; }
	.markdown-content :global(h1), .markdown-content :global(h2), .markdown-content :global(h3), .markdown-content :global(h4) { margin: 1.35rem 0 0.55rem; font-weight: 650; line-height: 1.3; letter-spacing: -0.02em; }
	.markdown-content :global(h1) { font-size: 1.35rem; }
	.markdown-content :global(h2) { font-size: 1.15rem; }
	.markdown-content :global(h3) { font-size: 1.02rem; }
	.markdown-content :global(h4) { font-size: 0.95rem; }
	.markdown-content :global(ul), .markdown-content :global(ol) { margin: 0.6rem 0; padding-left: 1.5rem; }
	.markdown-content :global(ul) { list-style: disc; }
	.markdown-content :global(ol) { list-style: decimal; }
	.markdown-content :global(li) { padding-left: 0.2rem; margin: 0.2rem 0; }
	.markdown-content :global(li > ul), .markdown-content :global(li > ol) { margin: 0.2rem 0; }
	.markdown-content :global(strong) { font-weight: 650; color: hsl(var(--foreground)); }
	.markdown-content :global(a) { color: hsl(var(--primary)); text-decoration: underline; text-underline-offset: 3px; }
	.markdown-content :global(blockquote) { margin: 0.8rem 0; border-left: 3px solid hsl(var(--border)); padding: 0.15rem 0 0.15rem 0.9rem; color: hsl(var(--muted-foreground)); }
	.markdown-content :global(hr) { margin: 1rem 0; border: 0; border-top: 1px solid hsl(var(--border)); }
	.markdown-content :global(:not(pre) > code) { border: 1px solid hsl(var(--border)); border-radius: 0.35rem; background: hsl(var(--muted)); padding: 0.12rem 0.35rem; font-size: 0.88em; }
	.markdown-content :global(.code-block) { position: relative; margin: 0.9rem 0; overflow: hidden; border: 1px solid hsl(var(--border)); border-radius: 0.7rem; background: hsl(var(--muted) / 0.65); }
	.markdown-content :global(.code-language) { display: block; padding: 0.45rem 0.8rem; border-bottom: 1px solid hsl(var(--border)); color: hsl(var(--muted-foreground)); font-size: 0.7rem; text-transform: uppercase; }
	.markdown-content :global(pre) { overflow-x: auto; padding: 0.85rem 1rem; font-size: 0.82rem; line-height: 1.6; }
	.markdown-content :global(pre code) { white-space: pre; }
	.markdown-content :global(.table-wrap) { margin: 0.85rem 0; overflow-x: auto; border: 1px solid hsl(var(--border)); border-radius: 0.65rem; }
	.markdown-content :global(table) { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
	.markdown-content :global(th), .markdown-content :global(td) { padding: 0.55rem 0.75rem; border-bottom: 1px solid hsl(var(--border)); text-align: left; vertical-align: top; }
	.markdown-content :global(th) { background: hsl(var(--muted) / 0.7); font-weight: 600; }
	.markdown-content :global(tr:last-child td) { border-bottom: 0; }
</style>
