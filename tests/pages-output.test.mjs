import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const output = new URL("../dist/pages/", import.meta.url);

test("GitHub Pages output is a subpath-safe installable PWA", async () => {
  const html = await readFile(new URL("index.html", output), "utf8");
  assert.match(html, /href="\.\/manifest\.webmanifest"/);
  assert.match(html, /register\("\.\/sw\.js"/);
  assert.match(html, /安裝到手機／桌機/);
  assert.match(html, /© 2026 苗栗縣政府稅務局 Don Huang/);

  const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", output), "utf8"));
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.icons.every((icon) => icon.src.startsWith("./")));

  const serviceWorker = await readFile(new URL("sw.js", output), "utf8");
  assert.match(serviceWorker, /new URL\("\.\/",self\.location\.href\)/);
  assert.match(serviceWorker, /offline\.html/);

  for (const file of ["icon-192.png", "icon-512.png", "apple-touch-icon.png"]) {
    assert.ok((await stat(new URL(file, output))).size > 500);
  }
});
