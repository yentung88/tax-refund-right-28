"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type NavigatorWithStandalone = Navigator & { standalone?: boolean };

export function PwaControls() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as NavigatorWithStandalone).standalone === true;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

    const initialStatusTimer = window.setTimeout(() => {
      setIsInstalled(standalone);
      setShowIosHint(ios && !standalone);
      setIsOnline(navigator.onLine);
    }, 0);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
        // 網站仍可正常使用；離線能力會在下次成功註冊後啟用。
      });
    }

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
      setShowIosHint(false);
    };
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.clearTimeout(initialStatusTimer);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstallPrompt(null);
  }

  return (
    <div className="pwa-controls" aria-label="應用程式狀態">
      <span className={`connection-badge ${isOnline ? "online" : "offline"}`}>
        <span aria-hidden="true" />
        {isOnline ? "線上，可離線使用" : "離線模式"}
      </span>
      {installPrompt ? (
        <button className="install-button" type="button" onClick={install}>
          安裝到手機／桌機
        </button>
      ) : null}
      {isInstalled ? <span className="installed-badge">已安裝</span> : null}
      {showIosHint ? (
        <span className="ios-install-hint">iPhone／iPad：點選分享，再選「加入主畫面」</span>
      ) : null}
    </div>
  );
}
