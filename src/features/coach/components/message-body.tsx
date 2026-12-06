import Link from "next/link";
import type { ReactNode } from "react";

const linkPattern =
  /\[([^\]]+)\]\((\/[^\s)]+|https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|(?<![\w*])\*(?!\s)([^*\n]+?)(?<!\s)\*(?![\w*])/g;

const linkClass = "font-medium text-primary underline underline-offset-4";

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(linkPattern)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const [, label, href, bold, code, italic] = match;
    const key = `${keyPrefix}-${index++}`;
    if (label && href) {
      nodes.push(
        href.startsWith("/") ? (
          <Link key={key} href={href} className={linkClass}>
            {label}
          </Link>
        ) : (
          <a key={key} href={href} target="_blank" rel="noreferrer" className={linkClass}>
            {label}
          </a>
        ),
      );
    } else if (bold) {
      nodes.push(<strong key={key}>{bold}</strong>);
    } else if (italic) {
      nodes.push(<em key={key}>{italic}</em>);
    } else if (code) {
      nodes.push(
        <code
          key={key}
          className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[13px]"
        >
          {code}
        </code>,
      );
    }
    last = start + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const listLine = /^\s*([-*•]|\d+[.)])\s+/;

// Models often start a list on the line right after its heading. Give a list
// its own block wherever it starts or ends, so it renders as a list.
function separateLists(text: string) {
  const lines = text.replace(/\r/g, "").split("\n");
  return lines
    .map((line, index) => {
      const previous = lines[index - 1];
      const switched =
        index > 0 &&
        previous.trim() !== "" &&
        listLine.test(line) !== listLine.test(previous);
      return switched ? `\n${line}` : line;
    })
    .join("\n");
}

export function MessageBody({ text }: { text: string }) {
  const blocks = separateLists(text)
    .split(/\n{2,}/)
    .filter((b) => b.trim().length);

  return (
    <div className="min-w-0 space-y-3 text-[15px] leading-relaxed [overflow-wrap:anywhere]">
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n");
        if (lines.length >= 2 && lines.every((line) => line.trim().startsWith("|"))) {
          const rows = lines
            .map((line) =>
              line
                .trim()
                .replace(/^\|/, "")
                .replace(/\|$/, "")
                .split("|")
                .map((cell) => cell.trim()),
            )
            .filter((cells) => !cells.every((cell) => /^:?-{2,}:?$/.test(cell)));
          const [head, ...body] = rows;
          return (
            <div
              key={blockIndex}
              className="overflow-hidden rounded-2xl border border-border"
            >
              <table className="w-full text-sm">
                <thead className="bg-secondary/60">
                  <tr className="border-b border-border">
                    {head.map((cell, cellIndex) => (
                      <th
                        key={cellIndex}
                        className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground"
                      >
                        {inline(cell, `${blockIndex}-h-${cellIndex}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {body.map((cells, rowIndex) => (
                    <tr key={rowIndex}>
                      {cells.map((cell, cellIndex) => (
                        <td key={cellIndex} className="px-3 py-2 align-top tabular-nums">
                          {inline(cell, `${blockIndex}-${rowIndex}-${cellIndex}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        const isList = lines.every((line) => listLine.test(line));
        if (isList) {
          const ordered = /^\s*\d+[.)]/.test(lines[0]);
          const Tag = ordered ? "ol" : "ul";
          return (
            <Tag
              key={blockIndex}
              className={`space-y-1.5 pl-5 ${ordered ? "list-decimal" : "list-disc"} marker:text-primary`}
            >
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>
                  {inline(line.replace(listLine, ""), `${blockIndex}-${lineIndex}`)}
                </li>
              ))}
            </Tag>
          );
        }
        const heading = block.match(/^#{1,3}\s+(.+)$/);
        if (heading) {
          return (
            <p key={blockIndex} className="pt-1 font-bold tracking-tight">
              {heading[1]}
            </p>
          );
        }
        return (
          <p key={blockIndex}>
            {lines.map((line, lineIndex) => (
              <span key={lineIndex}>
                {inline(line, `${blockIndex}-${lineIndex}`)}
                {lineIndex < lines.length - 1 && <br />}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
