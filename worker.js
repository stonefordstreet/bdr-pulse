function toggle(tab) {
  if (!tab.url?.startsWith("https://")) return;
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const old = document.getElementById("stoneford-bdr-pulse");
      if (old) {
        if (old.dataset.pulse) old.remove();
        return;
      }
      const frame = document.createElement("iframe");
      frame.id = "stoneford-bdr-pulse";
      frame.dataset.pulse = "1";
      frame.title = "BDR Pulse";
      frame.src = chrome.runtime.getURL("panel.html");
      frame.style.cssText =
        "position:fixed!important;right:0!important;top:50%!important;transform:translateY(-50%)!important;z-index:2147483647!important;border:none!important;width:34px;height:min(600px,96vh);background:transparent!important";
      document.documentElement.append(frame);
      function resize(e) {
        if (!frame.isConnected) {
          removeEventListener("message", resize);
          return;
        }
        if (
          e.source === frame.contentWindow &&
          e.origin === chrome.runtime.getURL("").slice(0, -1) &&
          ["quiet", "rail", "full"].includes(e.data)
        ) {
          frame.style.width = {
            quiet: "24px",
            rail: "74px",
            full: "min(386px,100vw)",
          }[e.data];
          frame.style.height = {
            quiet: "90px",
            rail: "346px",
            full: "min(620px,96vh)",
          }[e.data];
        }
      }
      addEventListener("message", resize);
    },
  });
}
chrome.action.onClicked.addListener(toggle);
async function badge() {
  const { pulse } = await chrome.storage.local.get("pulse");
  const count = (pulse?.tasks || []).filter((t) => t.at <= Date.now()).length;
  await chrome.action.setBadgeText({ text: count ? String(count) : "" });
}
async function schedule() {
  await chrome.alarms.create("pulse", { periodInMinutes: 1 });
  await badge();
}
chrome.runtime.onInstalled.addListener(schedule);
chrome.runtime.onStartup.addListener(schedule);
chrome.storage.onChanged.addListener(badge);
chrome.alarms.onAlarm.addListener(badge);
