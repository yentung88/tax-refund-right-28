import { copyFile, mkdir, rm, writeFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, "dist", "pages");
const sourceHtml = join(root, "standalone-a4-compare.html");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

let html = await readFile(sourceHtml, "utf8");

html = html.replace(
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#123d67"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="第28條退稅查詢"><link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./apple-touch-icon.png">',
);

html = html.replace(
  "</style>",
  '.pwa-bar{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin-top:18px}.pwa-status,.pwa-install,.pwa-ios{min-height:36px;border-radius:99px;padding:7px 12px;font-size:13px;font-weight:800}.pwa-status,.pwa-ios{border:1px solid #ffffff47;background:#ffffff14;color:#e4f3fa}.pwa-status:before{content:"";display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%;background:#7ce0b8;box-shadow:0 0 0 4px #7ce0b822}.pwa-status.offline:before{background:#ffd47a}.pwa-install{display:none;border:1px solid #fff;background:#fff;color:#102a43;cursor:pointer}.pwa-ios{display:none;border-radius:12px}@media(max-width:740px){.pwa-ios{width:100%;line-height:1.5}}@media print{.pwa-bar{display:none!important}}</style>',
);

html = html.replace(
  "</div></header>",
  '<div class="pwa-bar" aria-label="應用程式狀態"><span id="pwaStatus" class="pwa-status">線上，可離線使用</span><button id="pwaInstall" class="pwa-install" type="button">安裝到手機／桌機</button><span id="pwaIos" class="pwa-ios">iPhone／iPad：點選分享，再選「加入主畫面」</span></div></div></header>',
);

html = html.replace(
  "</body>",
  `<script>(()=>{
const status=document.getElementById("pwaStatus"),install=document.getElementById("pwaInstall"),ios=document.getElementById("pwaIos");let promptEvent=null;
const updateOnline=()=>{const online=navigator.onLine;status.textContent=online?"線上，可離線使用":"離線模式";status.classList.toggle("offline",!online)};
updateOnline();addEventListener("online",updateOnline);addEventListener("offline",updateOnline);
const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
if(!standalone&&/iphone|ipad|ipod/i.test(navigator.userAgent))ios.style.display="inline-flex";
addEventListener("beforeinstallprompt",event=>{event.preventDefault();promptEvent=event;install.style.display="inline-flex"});
install.addEventListener("click",async()=>{if(!promptEvent)return;await promptEvent.prompt();await promptEvent.userChoice;promptEvent=null;install.style.display="none"});
addEventListener("appinstalled",()=>{promptEvent=null;install.style.display="none";ios.style.display="none";status.textContent="已安裝"});
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(()=>{});
})();</script></body>`,
);

await writeFile(join(output, "index.html"), html, "utf8");

const manifest = {
  name: "稅捐稽徵法第28條退稅請求權期間判斷工具",
  short_name: "第28條退稅查詢",
  description: "依錯誤歸責對象與稅款繳納日期，判斷退稅請求權期間。",
  lang: "zh-Hant",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: "#f3f6f9",
  theme_color: "#123d67",
  orientation: "any",
  icons: [
    { src: "./icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "./icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
  ],
};
await writeFile(join(output, "manifest.webmanifest"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

const serviceWorker = `const CACHE_NAME="tax28-github-pages-v1";
const ROOT=new URL("./",self.location.href).toString();
const APP_SHELL=["./","./index.html","./offline.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png"].map(path=>new URL(path,self.location.href).toString());
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{const request=event.request,url=new URL(request.url);if(request.method!=="GET"||url.origin!==self.location.origin)return;if(request.mode==="navigate"){event.respondWith(fetch(request).then(response=>{const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));return response}).catch(async()=>await caches.match(request)||await caches.match(ROOT)||caches.match(new URL("./offline.html",self.location.href).toString())));return}event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy))}return response})))})
`;
await writeFile(join(output, "sw.js"), serviceWorker, "utf8");

for (const file of ["icon-192.png", "icon-512.png", "apple-touch-icon.png", "offline.html"]) {
  await copyFile(join(root, "public", file), join(output, file));
}
await writeFile(join(output, ".nojekyll"), "", "utf8");

console.log(`GitHub Pages PWA built at ${output}`);
