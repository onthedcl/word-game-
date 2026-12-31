/* Castle's Gammon Salmon: shows "your turn" notifications while the game is closed. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) { m = { title: "Castle's Gammon Salmon", body: e.data ? e.data.text() : '' }; }
  const url = m.url || '/castle/';
  e.waitUntil((async () => {
    // Always show it: Safari stops push for sites that receive one without showing anything.
    if (self.navigator.setAppBadge && m.kind !== 'chat') { try { await self.navigator.setAppBadge(1); } catch (x) {} }
    await self.registration.showNotification(m.title || "Castle's Gammon Salmon", {
      body: m.body || '', ...(m.kind === 'chat' || !m.tag ? {} : { tag: m.tag, renotify: true }),
      icon: '/castle/icon-192.png', badge: '/castle/icon-192.png', data: { url },
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/castle/', self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.location.origin + '/castle')) {
        await w.focus();
        w.postMessage({ t: 'open', url });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
