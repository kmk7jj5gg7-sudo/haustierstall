// Nimmt Push-Benachrichtigungen an, auch wenn das Spiel geschlossen ist.
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Pfotania', { body: d.body || '', icon: 'icon-192.png?v=2', tag: d.tag }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    return l.length ? l[0].focus() : self.clients.openWindow('./');
  }));
});

// Bilder: einmal laden, dann vom Handy nehmen (die Dateinamen aendern sich mit dem Inhalt)
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || !/\/bilder\/[0-9a-f]{12}\.png$/.test(e.request.url)) return;
  e.respondWith(caches.open('bilder').then(function (c) {
    return c.match(e.request.url).then(function (da) {
      return da || fetch(e.request.url).then(function (r) { if (r.ok) c.put(e.request.url, r.clone()); return r; });
    });
  }));
});
