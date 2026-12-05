import { FileCode2 } from "lucide-react";

const extensions: Record<string, string> = {
  javascript: "js",
  typescript: "ts",
  python: "py",
  sql: "sql",
};

// Read-only code in the editor's colours, with line numbers.
export function CodeView({
  code,
  language,
  aside,
}: {
  code: string;
  language: string | null;
  aside?: React.ReactNode;
}) {
  const lines = code.replace(/\s+$/, "").split("\n");
  const file = language ? `solution.${extensions[language] ?? "txt"}` : "answer.md";
  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-[#0f1117] text-white shadow-[0_8px_30px_-12px_rgb(16_24_40/0.45)] ring-1 ring-black/20">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#151821] py-2 pr-3 pl-3">
        <span className="flex h-8 min-w-0 items-center gap-2 rounded-lg bg-white/[0.06] px-3 font-mono text-[13px] whitespace-nowrap text-white/90">
          <FileCode2 className="size-3.5 text-[#61afef]" aria-hidden />
          <span className="truncate">{file}</span>
          <span className="hidden text-white/40 sm:inline">· read only</span>
        </span>
        {aside}
      </div>
      <pre className="max-h-[50dvh] min-h-0 overflow-auto py-3 font-mono text-[13px] leading-[1.65]">
        {lines.map((line, index) => (
          <div key={index} className="flex">
            <span className="w-12 shrink-0 pr-4 text-right text-[#4b5263] select-none">
              {index + 1}
            </span>
            <span className="pr-4 whitespace-pre text-[#d4d7de]">{line || " "}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}
