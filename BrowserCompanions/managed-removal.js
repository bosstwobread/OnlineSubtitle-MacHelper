"use strict";

(() => {
  const api = globalThis.browser ?? chrome;
  const host = "com.localaibasetools.companion";
  const extension = "com.nelson007.online-subtitle";
  const reconnectAlarm = "machelper-removal-reconnect";
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
  let activePort;

  function reconnectLater() {
    // An alarm also wakes a suspended MV3 background after MacHelper restarts.
    api.alarms.create(reconnectAlarm, { delayInMinutes: 1 });
  }

  function connect() {
    if (activePort || typeof api.management?.uninstallSelf !== "function") return;
    let port;
    try {
      port = api.runtime.connectNative(host);
    } catch {
      reconnectLater();
      return;
    }
    activePort = port;
    let ready = false;
    let acceptedID;
    let dispatched = false;
    port.onDisconnect.addListener(() => {
      void chrome.runtime.lastError;
      if (activePort !== port) return;
      activePort = undefined;
      if (!dispatched) reconnectLater();
    });
    port.onMessage.addListener(message => {
      if (activePort !== port || dispatched || !message) return;
      if (message.type === "removalReady" && Object.keys(message).length === 1) {
        ready = true;
        return;
      }
      const { requestID } = message;
      if (!ready || Object.keys(message).length !== 2 ||
          typeof requestID !== "string" || requestID.length !== 36 || !uuid.test(requestID)) return;
      function report(status) {
        try { port.postMessage({ type: "uninstallResult", requestID, status }); } catch {}
      }
      // A successful uninstall can destroy this port before any queued reply
      // reaches the host. Wait for its confirmation of our earlier receipt.
      if (message.type === "uninstallSelf" && acceptedID === undefined) {
        if (typeof api.management?.uninstallSelf !== "function") {
          report("failed");
          return;
        }
        acceptedID = requestID;
        report("accepted");
        return;
      }
      if (message.type !== "confirmUninstallSelf" || acceptedID !== requestID) return;
      dispatched = true;
      try {
        const result = api.management.uninstallSelf({ showConfirmDialog: false });
        Promise.resolve(result).catch(() => report("failed"));
      } catch {
        report("failed");
      }
    });
    try {
      port.postMessage({ type: "watchRemoval", extension });
    } catch {
      activePort = undefined;
      port.disconnect();
      reconnectLater();
    }
  }

  api.runtime.onStartup.addListener(connect);
  api.runtime.onInstalled.addListener(connect);
  api.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === reconnectAlarm) connect();
  });
  connect();
})();
