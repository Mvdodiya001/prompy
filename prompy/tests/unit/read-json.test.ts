import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readJson } from "@/lib/server/read-json";

const status = (promise: Promise<unknown>) =>
  promise.then(() => 0, (error: { status?: number }) => error.status ?? -1);

/** A request whose body arrives in chunks, with no Content-Length header. */
function chunked(chunks: string[], hooks: { onCancel?: () => void; onPull?: () => void } = {}) {
  const encoder = new TextEncoder();
  let index = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      hooks.onPull?.();
      if (index < chunks.length) controller.enqueue(encoder.encode(chunks[index++]));
      else controller.close();
    },
    cancel: hooks.onCancel,
  });
  return new Request("http://localhost/x", { method: "POST", body, duplex: "half" } as RequestInit);
}

describe("readJson", () => {
  it("parses a normal body, including multi-byte text split across chunks", async () => {
    const text = JSON.stringify({ a: "गणित" });
    const bytes = new TextEncoder().encode(text);
    const request = new Request("http://localhost/x", {
      method: "POST",
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(bytes.slice(0, 11));
          controller.enqueue(bytes.slice(11));
          controller.close();
        },
      }),
      duplex: "half",
    } as RequestInit);
    assert.deepEqual(await readJson(request), { a: "गणित" });
  });

  it("rejects a declared length over the limit without reading", async () => {
    const request = new Request("http://localhost/x", {
      method: "POST",
      headers: { "content-length": "999999" },
      body: "{}",
    });
    assert.equal(await status(readJson(request, 100)), 413);
  });

  it("stops reading a body with no declared length once it passes the limit", async () => {
    let cancelled = false;
    let pulled = 0;
    const big = Array.from({ length: 1000 }, () => "x".repeat(100));
    const request = chunked(big, { onCancel: () => (cancelled = true), onPull: () => pulled++ });
    assert.equal(await status(readJson(request, 250)), 413);
    assert.ok(cancelled, "the stream should be cancelled");
    assert.ok(pulled < 50, `read too much: ${pulled} chunks`);
  });

  it("rejects bad JSON, an empty body and invalid UTF-8", async () => {
    assert.equal(await status(readJson(chunked(["{nope"]))), 400);
    assert.equal(await status(readJson(new Request("http://localhost/x", { method: "POST" }))), 400);
    const bad = new Request("http://localhost/x", { method: "POST", body: new Uint8Array([0x22, 0xff, 0x22]) });
    assert.equal(await status(readJson(bad)), 400);
  });
});
