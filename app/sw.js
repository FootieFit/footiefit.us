// Shows new-lead notifications. It keeps no pages or files, so the app always loads the newest version.
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || 'New lead', { body: d.b || 'Tap to open Sales.', icon: 'icon-192.png?v=2', tag: 'lead-' + (d.id || ''), data: 1 }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (L) {
    var w = L.filter(function (c) { return c.url.indexOf(self.registration.scope) === 0; })[0];
    if (!w) return self.clients.openWindow('./#sales');
    w.postMessage('sales'); return w.focus();
  }));
});
