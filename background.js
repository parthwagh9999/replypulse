// ReplyPulse — Due Follow-Up Checker
async function checkDue() {
  const { rpItems = [] } = await chrome.storage.local.get("rpItems");
  const now = Date.now();
  const due = rpItems.filter((i) => i.status === "waiting" && i.dueAt <= now);
  let changed = false;

  for (const item of due) {
    if (!item.notified) {
      item.notified = true;
      changed = true;
      chrome.notifications.create(item.id, {
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: `Follow-up Due: ${item.recipient}`,
        message: `Time to nudge "${item.subject}"`
      });
    }
  }

  if (changed) {
    await chrome.storage.local.set({ rpItems });
  }
  await chrome.action.setBadgeText({ text: due.length ? String(due.length) : "" });
  await chrome.action.setBadgeBackgroundColor({ color: "#F59E0B" });
}

function ensureAlarm() {
  chrome.alarms.create("rp_check", { periodInMinutes: 15 });
  checkDue();
}

chrome.runtime.onInstalled.addListener(ensureAlarm);
chrome.runtime.onStartup.addListener(ensureAlarm);
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === "rp_check") checkDue();
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.rpItems) checkDue();
});

chrome.notifications.onClicked.addListener(async (notificationId) => {
  chrome.notifications.clear(notificationId);
  const { rpItems = [] } = await chrome.storage.local.get("rpItems");
  const item = rpItems.find((i) => i.id === notificationId);
  if (item?.url && /^https?:/i.test(item.url)) {
    chrome.tabs.create({ url: item.url });
  }
});
