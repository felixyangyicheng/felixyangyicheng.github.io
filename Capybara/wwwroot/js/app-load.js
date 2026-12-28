// Loads a classic script once, on demand, so pages that are the only consumers
// of a script do not pay its download on every navigation (index.html used to
// ship file-transfer.js and pushNotifications.js globally).
const loaded = new Map();

export function ensureScript(url) {
    if (!loaded.has(url)) {
        loaded.set(url, new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.async = false;
            script.onload = () => resolve();
            script.onerror = () => {
                loaded.delete(url);
                reject(new Error('Échec du chargement du script : ' + url));
            };
            document.head.appendChild(script);
        }));
    }
    return loaded.get(url);
}
