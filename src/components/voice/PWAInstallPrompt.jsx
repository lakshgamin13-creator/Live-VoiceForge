import { useEffect, useState } from "react";
import { Download, X, Share } from "lucide-react";
import { Capacitor } from "@capacitor/core";

export default function PWAInstallPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [showIOS, setShowIOS] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;

    const onBeforeInstall = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setShowIOS(false);
      setDismissed(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setShowIOS(isIOS && !isStandalone);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || (!installEvent && !showIOS)) return null;

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-4 right-4 z-[100] w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-cyan-400/30 bg-slate-950/95 p-4 text-white shadow-2xl backdrop-blur-xl">
      <button aria-label="Dismiss install prompt" onClick={() => setDismissed(true)} className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white">
        <X size={16} />
      </button>
      <div className="flex items-start gap-3 pr-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 text-cyan-300">
          <Download size={21} />
        </div>
        <div>
          <p className="font-semibold">Install Live Voice Forger</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {showIOS
              ? "On iPhone or iPad, tap Share, then choose Add to Home Screen."
              : "Add the studio to your device for a dedicated app window and home-screen icon."}
          </p>
        </div>
      </div>
      {installEvent && (
        <button onClick={install} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">
          <Download size={16} /> Install app
        </button>
      )}
      {showIOS && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs text-slate-200">
          <Share size={15} /> Share menu <span className="text-slate-500">→</span> Add to Home Screen
        </div>
      )}
    </div>
  );
}