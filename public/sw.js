// Service worker for the admin PWA: receives web push and opens the CRM.
// No offline caching on purpose — the admin is live data.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: "Washing Wheelies", body: event.data.text(), url: "/admin" };
  }
  event.waitUntil(
    self.registration
      .showNotification(payload.title || "Washing Wheelies", {
        body: payload.body || "",
        icon: "/ww-admin-192.png",
        data: { url: payload.url || "/admin" },
      })
      .then(syncBadge),
  );
});

// Home-screen icon badge = number of undismissed notifications. Opening the
// app clears both (see badge-sync.tsx).
async function syncBadge() {
  if (!navigator.setAppBadge) return;
  try {
    const open = await self.registration.getNotifications();
    if (open.length > 0) await navigator.setAppBadge(open.length);
    else await navigator.clearAppBadge();
  } catch {
    // Badging unsupported here — fine, notifications still work.
  }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/admin";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        for (const client of windows) {
          if (client.url.includes("/admin") && "focus" in client) {
            client.navigate(url);
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      })
      .then(syncBadge),
  );
});
