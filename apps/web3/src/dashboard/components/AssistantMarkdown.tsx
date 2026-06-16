import type { ReactNode } from 'react';

type Block =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'code'; lang: string; code: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' };

const INLINE_RE =
  /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\([^)]+\))/g;

function safeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  return null;
}

function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE_RE)) {
    const idx = match.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const token = match[0];
    const key = `${idx}-${token.length}`;
    if (token.startsWith('`') && token.endsWith('`')) {
      out.push(
        <code
          key={key}
          className="rounded bg-[var(--app-header-hover-alt)] px-1 py-0.5 font-mono text-[11.5px] text-[var(--fg-primary)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      out.push(
        <strong key={key} className="font-semibold text-[var(--fg-primary)]">
          {renderInline(token.slice(2, -2))}
        </strong>,
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      out.push(<del key={key}>{renderInline(token.slice(2, -2))}</del>);
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      out.push(<em key={key}>{renderInline(token.slice(1, -1))}</em>);
    } else if (token.startsWith('[')) {
      const sep = token.indexOf('](');
      const label = token.slice(1, sep);
      const href = safeHref(token.slice(sep + 2, -1));
      out.push(
        href ? (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--link-source)] underline underline-offset-2 hover:opacity-80"
          >
            {renderInline(label)}
          </a>
        ) : (
          <span key={key}>{label}</span>
        ),
      );
    }
    last = idx + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableDivider(line: string): boolean {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block (handles unclosed fences gracefully while streaming)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i]!.trim().startsWith('```')) {
        codeLines.push(lines[i]!);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      blocks.push({
        type: 'heading',
        level: heading[1]!.length as 1 | 2 | 3 | 4,
        text: heading[2]!,
      });
      i += 1;
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableDivider(lines[i + 1]!)) {
      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.trim().includes('|')) {
        rows.push(splitTableRow(lines[i]!));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith('>')) {
        quoteLines.push(lines[i]!.trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', lines: quoteLines });
      continue;
    }

    // Unordered or ordered list
    const ulMatch = line.match(/^\s*[-*+]\s+(.+)$/);
    const olMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (ulMatch || olMatch) {
      const ordered = Boolean(olMatch);
      const itemRe = ordered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/;
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i]!;
        const match = current.match(itemRe);
        if (match) {
          items.push(match[1]!);
          i += 1;
        } else if (/^\s{2,}\S/.test(current) && items.length > 0) {
          items[items.length - 1] = `${items[items.length - 1]} ${current.trim()}`;
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    // Paragraph: collect until blank line or block starter
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i]!;
      const nextTrimmed = next.trim();
      if (
        !nextTrimmed ||
        nextTrimmed.startsWith('```') ||
        nextTrimmed.startsWith('>') ||
        /^(#{1,4})\s+/.test(nextTrimmed) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(nextTrimmed) ||
        /^\s*[-*+]\s+/.test(next) ||
        /^\s*\d+[.)]\s+/.test(next)
      ) {
        break;
      }
      paraLines.push(nextTrimmed);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
  }

  return blocks;
}

const HEADING_CLASS: Record<1 | 2 | 3 | 4, string> = {
  1: 'text-[14px] font-semibold text-[var(--fg-primary)] mt-1',
  2: 'text-[13.5px] font-semibold text-[var(--fg-primary)] mt-1',
  3: 'text-[13px] font-semibold text-[var(--fg-primary)] mt-0.5',
  4: 'text-[12.5px] font-semibold text-[var(--fg-primary)] mt-0.5',
};

/** Renders Workspace Assistant markdown responses safely without HTML injection. */
export function AssistantMarkdown({ content }: { content: string }) {
  const blocks = parseBlocks(content);

  return (
    <div
      data-testid="assistant-answer"
      className="flex flex-col gap-2 text-[var(--fg-body)] break-words leading-[1.55]"
    >
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            const Tag = `h${block.level}` as 'h1' | 'h2' | 'h3' | 'h4';
            return (
              <Tag key={index} className={HEADING_CLASS[block.level]}>
                {renderInline(block.text)}
              </Tag>
            );
          }
          case 'paragraph':
            return (
              <p key={index} className="whitespace-pre-wrap">
                {renderInline(block.text)}
              </p>
            );
          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag
                key={index}
                className={
                  block.ordered
                    ? 'list-decimal pl-4.5 flex flex-col gap-1'
                    : 'list-disc pl-4.5 flex flex-col gap-1'
                }
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInline(item)}</li>
                ))}
              </ListTag>
            );
          }
          case 'code':
            return (
              <pre
                key={index}
                className="overflow-x-auto rounded-lg border border-[var(--edge-reasoning)] bg-[var(--app-header-hover-alt)] p-2.5 font-mono text-[11.5px] text-[var(--fg-primary)]"
              >
                <code>{block.code}</code>
              </pre>
            );
          case 'quote':
            return (
              <blockquote
                key={index}
                className="border-l-2 border-[var(--edge-reasoning)] pl-2.5 text-[var(--fg-muted)]"
              >
                {block.lines.map((line, lineIdx) => (
                  <p key={lineIdx}>{renderInline(line)}</p>
                ))}
              </blockquote>
            );
          case 'table':
            return (
              <div key={index} className="overflow-x-auto rounded-lg border border-[var(--edge-reasoning)]">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[var(--edge-reasoning)] bg-[var(--app-header-hover-alt)]">
                      {block.headers.map((header, hIdx) => (
                        <th key={hIdx} className="px-2.5 py-1.5 font-semibold text-[var(--fg-primary)]">
                          {renderInline(header)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-[var(--edge-reasoning)] last:border-b-0">
                        {block.headers.map((_, cIdx) => (
                          <td key={cIdx} className="px-2.5 py-1.5">
                            {renderInline(row[cIdx] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'hr':
            return <hr key={index} className="border-t border-[var(--edge-reasoning)] my-0.5" />;
        }
      })}
    </div>
  );
}
