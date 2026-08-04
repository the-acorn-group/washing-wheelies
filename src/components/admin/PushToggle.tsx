import { useEffect, useState } from "react";
import { actions } from "astro:actions";

const VAPID_PUBLIC_KEY = import.meta.env.PUBLIC_VAPID_PUBLIC_KEY;

type PushState =
  | "loading"
  | "unsupported" // browser has no push, or server has no VAPID keys
  | "needs-install" // iOS Safari outside the installed PWA
  | "off"
  | "on"
  | "denied"
  | "busy";

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function getRegistration() {
  return navigator.serviceWorker.register("/sw.js");
}

export default function PushToggle() {
  const [state, setState] = useState<PushState>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      if (!VAPID_PUBLIC_KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        // iOS Safari only exposes PushManager once the site runs as an
        // installed home-screen app.
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
        const standalone = window.matchMedia("(display-mode: standalone)").matches;
        setState(VAPID_PUBLIC_KEY && ios && !standalone ? "needs-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setState("denied");
        return;
      }
      try {
        const registration = await getRegistration();
        const sub = await registration.pushManager.getSubscription();
        setState(sub ? "on" : "off");
      } catch {
        setState("unsupported");
      }
    })();
  }, []);

  async function enable() {
    setState("busy");
    setError("");
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        setState("denied");
        return;
      }
      const registration = await getRegistration();
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY!) as BufferSource,
      });
      const json = sub.toJSON();
      const { error: actionError } = await actions.admin.subscribePush({
        endpoint: sub.endpoint,
        keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
      });
      if (actionError) {
        await sub.unsubscribe();
        setError(actionError.message);
        setState("off");
        return;
      }
      setState("on");
    } catch (err) {
      console.error("[push] enable failed", err);
      setError("Couldn't enable notifications on this device.");
      setState("off");
    }
  }

  async function disable() {
    setState("busy");
    setError("");
    try {
      const registration = await getRegistration();
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        await actions.admin.unsubscribePush({ endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState("off");
    } catch (err) {
      console.error("[push] disable failed", err);
      setError("Couldn't disable notifications on this device.");
      setState("on");
    }
  }

  return (
    <div className="rounded-md border border-black/10 bg-white p-5">
      <h2 className="font-semibold text-[16px]">Notifications on this device</h2>
      <p className="mt-1.5 text-[14px] text-(--brand-forest-deep)/70">
        Get a notification the moment a booking, enquiry, message or waitlist signup comes in — tap
        it to jump straight to the customer.
      </p>

      <div className="mt-4 flex items-center gap-3">
        {state === "loading" && (
          <span className="text-[14px] text-(--brand-forest-deep)/50">Checking…</span>
        )}
        {state === "unsupported" && (
          <span className="text-[14px] text-(--brand-forest-deep)/60">
            Notifications aren&rsquo;t available in this browser.
          </span>
        )}
        {state === "needs-install" && (
          <span className="text-[14px] text-(--brand-forest-deep)/60">
            On iPhone, first add the admin to your Home Screen (Share → Add to Home Screen), then
            enable notifications from the installed app.
          </span>
        )}
        {state === "denied" && (
          <span className="text-[14px] text-(--brand-forest-deep)/60">
            Notifications are blocked for this site — allow them in your browser settings, then come
            back here.
          </span>
        )}
        {(state === "off" || state === "on" || state === "busy") && (
          <>
            <button
              type="button"
              onClick={state === "on" ? disable : enable}
              disabled={state === "busy"}
              className={`rounded-md px-4 py-2 text-[14px] font-medium transition-opacity disabled:opacity-60 ${
                state === "on"
                  ? "border border-(--brand-forest-deep)/30 text-(--brand-forest-deep) hover:border-(--brand-forest-deep)"
                  : "bg-(--brand-forest-deep) text-white hover:bg-black"
              }`}
            >
              {state === "busy" ? "Working…" : state === "on" ? "Turn off" : "Turn on"}
            </button>
            {state === "on" && (
              <span className="text-[13.5px] font-medium text-emerald-700">Enabled ✓</span>
            )}
          </>
        )}
      </div>
      {error && <p className="mt-2 text-[13.5px] text-rose-700">{error}</p>}
    </div>
  );
}
