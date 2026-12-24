// Part of the service worker: as soon as a new version is downloaded, open pages load it.
// Rooms and local games are saved, so a page comes back where it was.
self.addEventListener('activate', () => { self.clients.matchAll({ type: 'window' }).then(all => all.forEach(c => c.navigate(c.url).catch(() => {}))); });
