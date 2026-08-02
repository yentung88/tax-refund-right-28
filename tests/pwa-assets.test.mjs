import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const publicUrl = new URL("../public/", import.meta.url);

test("PWA manifest includes installability fields and icons", async () => {
  const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", publicUrl), "utf8"));
  assert.equal(manifest.lang, "zh-Hant");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.name.includes("退稅請求權"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512"));

  for (const file of ["icon-192.png", "icon-512.png", "apple-touch-icon.png"]) {
    assert.ok((await stat(new URL(file, publicUrl))).size > 500);
  }
});

test("service worker provides offline app shell", async () => {
  const serviceWorker = await readFile(new URL("sw.js", publicUrl), "utf8");
  assert.match(serviceWorker, /CACHE_NAME/);
  assert.match(serviceWorker, /offline\.html/);
  assert.match(serviceWorker, /request\.mode === "navigate"/);
});
