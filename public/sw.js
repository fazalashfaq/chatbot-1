/* Service worker for EV Range Tracker PWA.
   Handles install/activate, daily reminder push notifications, and notification taps. */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Show the daily reminder notification pushed by the cron job.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = {};
  }
  const title = data.title || "EV Range Tracker";
  const options = {
    body: data.body || "Time to snap today's dashboard photo 📸",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: "daily-reminder",
    data: { url: data.url || "/capture" },
    requireInteraction: false,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Focus or open the app when the user taps the notification.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/capture";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
