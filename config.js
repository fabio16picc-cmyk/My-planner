window.MY_PLANNER_CONFIG = {
  supabaseUrl: "https://atlnuwqcjiophhquuzyl.supabase.co",
  supabaseAnonKey: "sb_publishable_p9HU5GNeeys69J3EzxvVPA_jmCdHzJJ",
  vapidPublicKey: "BJPKmRzTs_2svaV7YODmzwkzh3KzxmZawgJ-DK1xtE6EFrL8f_UEgdVyereaI2q1kW30r4xTw_cc5m0CnqD5Tdk"
};
```[cite: 1, 4]

In **`app.js`** sostituisci la funzione `enableNotifications` con questa versione che chiede il permesso, registra la sottoscrizione push tramite il Service Worker e la salva su Supabase:

```javascript
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
}

async function enableNotifications() {
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    alert("Questo browser non supporta le notifiche push.");
    return;
  }
  if (!currentUser || !client) {
    alert("Devi prima accedere con il tuo account.");
    return;
  }
  if (!cfg.vapidPublicKey || cfg.vapidPublicKey.includes("INCOLLA")) {
    alert("Manca vapidPublicKey in config.js.");
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    alert("Le notifiche non sono state autorizzate.");
    return;
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(cfg.vapidPublicKey)
    });
  }

  const subJson = subscription.toJSON();
  const keys = subJson.keys || {};
  const { error } = await client
    .from("push_subscriptions")
    .upsert({
      user_id: currentUser.id,
      endpoint: subJson.endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth
    }, { onConflict: "endpoint" });

  if (error) {
    alert("Errore nel salvataggio della sottoscrizione: " + error.message);
    return;
  }

  alert("Notifiche attivate e dispositivo salvato per i promemoria!");
}
