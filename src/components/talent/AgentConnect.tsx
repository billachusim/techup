import { useState } from "react";
import { Bot, Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MCP_PUBLIC_URL,
  claudeCodeCommand,
  cursorInstallUrl,
  mcpConfigJson,
  vscodeInstallUrl,
} from "@/lib/mcp-connect";

function CopyBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked; the text stays selectable */
    }
  };
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Button type="button" variant="ghost" size="sm" onClick={copy} aria-label={`Copy ${label}`}>
          {copied ? <Check size={14} className="mr-1" /> : <Copy size={14} className="mr-1" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 text-xs leading-relaxed">
        <code>{text}</code>
      </pre>
    </div>
  );
}

const AgentConnect = () => (
  <section id="ai-agents" className="scroll-mt-24 px-4 pb-16">
    <div className="container mx-auto max-w-6xl rounded-lg border border-border bg-card p-6 md:p-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <Bot size={22} />
            <span className="text-sm font-semibold uppercase tracking-wide">For AI agents and recruiters</span>
          </div>
          <h2 className="text-2xl font-bold">Search our talent from your AI assistant</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Connect Claude, Cursor, VS Code or your own hiring agent to Tech Faculty's free, read-only AI tools. Ask it
            for "vetted React developers in Nigeria" and it returns matching talent, open roles, pay-per-task services
            and programmes, with links back here to send a brief. No sign-in or API key needed.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={cursorInstallUrl()}>
              <Button type="button">
                Add to Cursor <ExternalLink size={14} className="ml-2" />
              </Button>
            </a>
            <a href={vscodeInstallUrl()}>
              <Button type="button" variant="outline">
                Add to VS Code <ExternalLink size={14} className="ml-2" />
              </Button>
            </a>
          </div>
          <p className="text-xs text-muted-foreground">
            Server address: <code className="break-all">{MCP_PUBLIC_URL}</code>. Results show first names, headlines
            and top skills only; introductions go through Tech Faculty.
          </p>
        </div>
        <div className="space-y-4">
          <CopyBlock label="Claude Desktop, Cursor, Windsurf (config file)" text={mcpConfigJson()} />
          <CopyBlock label="Claude Code (terminal)" text={claudeCodeCommand()} />
        </div>
      </div>
    </div>
  </section>
);

export default AgentConnect;
