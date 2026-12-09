"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Copy } from "lucide-react";
import type { Resource } from "@/lib/data";

import { NotFound } from "@/components/ui/NotFound";

export function Playground({
  all,
  toast,
}: {
  all: Resource[];
  toast: (s: string) => void;
}) {
  const prompts = useMemo(() => all.filter((x) => x.kind === "Prompt"), [all]);
  const [selected, setSelected] = useState(prompts[0]?.slug || "");
  const [vars, setVars] = useState<Record<string, string>>({});
  const [input, setInput] = useState("");
  const [run, setRun] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("prompt");
    if (q && prompts.some((x) => x.slug === q)) setSelected(q);
  }, [prompts]);
  const resource = prompts.find((x) => x.slug === selected) || prompts[0];
  if (!resource) return <NotFound />;
  const assembled =
    resource.content.replace(
      /\{(.*?)\}/g,
      (_, name: string) => vars[name] || `{${name}}`,
    ) + (input ? "\n\nAdditional context: " + input : "");
  return (
    <div className="page-wrap standard-page playground-page">
      <div className="page-intro">
        <span className="small-label">THE EXPERIMENT TABLE</span>
        <h1>
          Prompt <em>playground.</em>
        </h1>
        <p>
          Shape a prompt, see how it comes together, and test a sample response.
          No AI connection is required.
        </p>
      </div>
      <div className="playground-layout">
        <div className="play-editor">
          <label className="field-label">
            Select a prompt
            <select
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value);
                setVars({});
                setRun(false);
              }}
            >
              {prompts.map((x) => (
                <option value={x.slug} key={x.slug}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <div className="editor-section">
            <h3>Make it yours</h3>
            {resource.variables.map((v) => (
              <label className="field-label" key={v}>
                {v}
                <input
                  value={vars[v] || ""}
                  placeholder={"Enter " + v}
                  onChange={(e) => setVars({ ...vars, [v]: e.target.value })}
                />
              </label>
            ))}
            <label className="field-label">
              Additional context
              <textarea
                rows={5}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Add details or an example to guide the prompt"
              />
            </label>
          </div>
          <div className="editor-actions">
            <button className="button" onClick={() => setRun(true)}>
              Run demonstration <ArrowRight size={16} />
            </button>
            <button
              className="button-outline"
              onClick={() => {
                setVars({});
                setInput("");
                setRun(false);
              }}
            >
              Reset
            </button>
          </div>
        </div>
        <div className="play-output">
          <div className="output-head">
            <span>ASSEMBLED PROMPT</span>
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(assembled);
                toast("Prompt copied to clipboard");
              }}
            >
              <Copy size={15} /> Copy
            </button>
          </div>
          <pre>{assembled}</pre>
          {run && (
            <div className="demo-response">
              <span>SIMULATED RESPONSE · DEMONSTRATION</span>
              <h3>A useful first direction</h3>
              <p>
                {resource.exampleOutput} Start by clarifying your audience,
                gathering the right context and choosing a small first
                experiment. Then iterate on what you learn.
              </p>
              <small>
                This is sample content, not an AI-generated response.
              </small>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
