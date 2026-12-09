import React, { useMemo } from 'react';
import katex from 'katex';
import DOMPurify from 'dompurify';

interface MathHtmlProps {
  content: string;
  className?: string;
}

const BLOCK_LATEX_HINT = /\\begin\{|\\displaystyle|\\\\/;

function renderRichMathHtml(raw: string): string {
  if (!raw) return '';

  const tokens: string[] = [];
  const stash = (expr: string, forceBlock = false): string => {
    const trimmed = expr.trim();
    const displayMode = forceBlock || BLOCK_LATEX_HINT.test(trimmed);
    let rendered = '';
    try {
      rendered = katex.renderToString(trimmed, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      rendered = `<code>${trimmed}</code>`;
    }
    const placeholder = `@@KATEX_TOKEN_${tokens.length}@@`;
    tokens.push(rendered);
    return placeholder;
  };

  // 1. Primary PracticePaper format: [latex]...[/latex]
  let processed = raw.replace(/\[latex\]([\s\S]*?)\[\/latex\]/gi, (_, expr: string) =>
    stash(expr, false)
  );

  // 2. Support $$...$$ and $...$ for any imported verified questions
  processed = processed.replace(/\$\$([\s\S]*?)\$\$/g, (_, expr: string) =>
    stash(expr, true)
  );
  processed = processed.replace(/(?<!\\)\$([^$\n]+?)\$/g, (_, expr: string) =>
    stash(expr, false)
  );

  // 3. Sanitize HTML safely before restoring KaTeX markup
  const cleanHtml = DOMPurify.sanitize(processed, {
    ALLOWED_TAGS: [
      'b',
      'strong',
      'i',
      'em',
      'u',
      'br',
      'p',
      'div',
      'span',
      'sup',
      'sub',
      'pre',
      'code',
      'ul',
      'ol',
      'li',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'img',
      'a',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'class', 'colspan', 'rowspan'],
  });

  // 4. Restore KaTeX HTML tokens
  return cleanHtml.replace(/@@KATEX_TOKEN_(\d+)@@/g, (_, idxStr: string) => {
    return tokens[Number(idxStr)] ?? '';
  });
}

export const MathHtml: React.FC<MathHtmlProps> = React.memo(({ content, className = '' }) => {
  const html = useMemo(() => renderRichMathHtml(content), [content]);

  return (
    <div
      className={`pyq-rich-content ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

MathHtml.displayName = 'MathHtml';
