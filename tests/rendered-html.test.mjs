import assert from "node:assert/strict";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);

async function render() {
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("renders the refund-right decision tool", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /退稅請求權期間判斷工具/);
  assert.match(html, /錯誤是否可歸責於政府機關/);
  assert.match(html, /稅款實際繳納日期/);
  assert.match(html, /法條說明/);
  assert.match(html, /manifest\.webmanifest/);
  assert.match(html, /苗栗縣政府稅務局 Don Huang/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});
