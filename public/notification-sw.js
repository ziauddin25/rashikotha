self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  const title =
    typeof payload.title === "string" ? payload.title : "Rashikotha";
  const options = {
    body:
      typeof payload.body === "string"
        ? payload.body
        : "Your daily horoscope is ready.",
    icon:
      typeof payload.icon === "string" ? payload.icon : "/icons/icon-192.png",
    badge:
      typeof payload.badge === "string" ? payload.badge : "/icons/icon-192.png",
    data: { url: typeof payload.url === "string" ? payload.url : "/" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url ?? "/",
    self.location.origin,
  );
  if (target.origin !== self.location.origin) return;
  event.waitUntil(self.clients.openWindow(target.toString()));
});
