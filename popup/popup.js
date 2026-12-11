const $ = (id) => document.getElementById(id);

let activeUrl = "";
let currentFilter = "waiting";
let confirmClearAll = false;
let confirmTimer = null;
let toastTimer = null;

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1700);
}

// Normalize business-day due timestamps to 9:00 AM local time
function addBusinessDaysMs(n, baseDate = new Date()) {
  const d = new Date(baseDate.getTime());
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added++;
  }
  d.setHours(9, 0, 0, 0);
  return d.getTime();
}

function toLocalDateInput(ms) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function extractActiveTabMeta(showFeedback = false) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeUrl = tab?.url && /^https?:/i.test(tab.url) ? tab.url : "";
  if (!tab?.id || !activeUrl) {
    if (showFeedback) toast("Open a webmail or web tab to extract");
    return;
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const host = location.hostname.toLowerCase();
        let subject = "";
        let recipient = "";

        if (host.includes("mail.google.com")) {
          subject = document.querySelector("h2.hP")?.innerText?.trim() || "";
          const people = [...document.querySelectorAll(".gD, span[email]")];
          const other = people.find((el) => {
            const name = el.getAttribute("name") || el.innerText || "";
            return name && !/^(me|to me)$/i.test(name.trim());
          });
          recipient = other ? (other.getAttribute("name") || other.innerText || "").trim() : "";
        } else if (host.includes("outlook.")) {
          subject =
            document.querySelector('[role="main"] [role="heading"]')?.innerText?.trim() ||
            document.querySelector('span[title][class*="subject"]')?.innerText?.trim() ||
            "";
          const recipEl = document.querySelector('[data-testid="recipient"], .OZZZK, .lpc-hoverTarget');
          recipient = recipEl?.innerText?.trim() || "";
        }

        if (!subject) {
          subject = document.title.replace(/\s*[-–|]\s*(Gmail|Outlook.*|Mail.*)$/i, "").trim();
        }
        return {
          subject: subject.slice(0, 90),
          recipient: recipient.replace(/<[^>]+>/g, "").trim().slice(0, 48),
          url: location.href
        };
      }
    });

    if (result) {
      if (result.url) activeUrl = result.url;
      if (result.subject) $("rSub").value = result.subject;
      if (result.recipient) $("rName").value = result.recipient;
      if (showFeedback) {
        toast(result.recipient ? `Extracted thread with ${result.recipient}` : "Extracted active tab title & URL");
      }
    }
  } catch {
    if (tab?.title) {
      $("rSub").value = tab.title.replace(/ - Gmail$| - Outlook$/i, "").slice(0, 80);
    }
    if (showFeedback) toast("Used tab title (DOM access restricted)");
  }
}

async function render() {
  const { rpItems = [] } = await chrome.storage.local.get("rpItems");
  const waiting = rpItems.filter((i) => i.status === "waiting").sort((a, b) => a.dueAt - b.dueAt);
  const done = rpItems.filter((i) => i.status === "done").sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

  $("activeTabBtn").textContent = `Active (${waiting.length})`;
  $("doneTabBtn").textContent = `Completed (${done.length})`;
  $("clearDoneBtn").style.display = currentFilter === "done" && done.length ? "inline-flex" : "none";

  const items = currentFilter === "waiting" ? waiting : done;
  const list = $("rpList");
  list.textContent = "";

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = currentFilter === "waiting"
      ? "Zero unanswered threads waiting!"
      : "No completed follow-ups yet.";
    list.appendChild(empty);
    return;
  }

  items.forEach((it) => {
    const due = it.status === "waiting" && it.dueAt <= Date.now();
    const row = document.createElement("div");
    row.className = "list-item";

    const info = document.createElement("div");
    info.className = "truncate";
    info.style.flex = "1";
    info.style.cursor = it.url ? "pointer" : "default";
    info.title = it.url ? `Open thread: ${it.url}` : it.subject;

    const topEl = document.createElement("div");
    topEl.style.fontWeight = "600";
    topEl.className = "truncate";
    topEl.textContent = `${it.recipient}: ${it.subject}`;

    const subEl = document.createElement("div");
    subEl.style.fontSize = "11px";
    subEl.style.color = due ? "#F59E0B" : "var(--muted)";
    if (it.status === "done") {
      subEl.textContent = "Closed " + new Date(it.completedAt || Date.now()).toLocaleDateString([], { month: "short", day: "numeric" });
    } else {
      subEl.textContent = due
        ? "Due for follow-up!"
        : "Due " + new Date(it.dueAt).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    }

    info.append(topEl, subEl);
    info.addEventListener("click", () => {
      if (it.url) chrome.tabs.create({ url: it.url });
    });

    const actions = document.createElement("div");
    actions.className = "item-actions";

    if (it.status === "waiting") {
      const cp = document.createElement("button");
      cp.className = "btn btn-xs";
      cp.textContent = "Nudge";
      cp.title = "Copy warm follow-up script";
      cp.addEventListener("click", async () => {
        const script = `Hi ${it.recipient},\n\nJust floating "${it.subject}" back to the top of your inbox in case it got buried. No rush at all — let me know when you have a moment!\n\nBest,`;
        try {
          await navigator.clipboard.writeText(script);
          toast("Warm follow-up copied!");
        } catch {
          toast("Clipboard blocked");
        }
      });

      const snooze1 = document.createElement("button");
      snooze1.className = "btn btn-ghost btn-xs";
      snooze1.textContent = "+1d";
      snooze1.title = "Snooze +1 business day";
      snooze1.addEventListener("click", async () => {
        const base = new Date(Math.max(Date.now(), it.dueAt));
        it.dueAt = addBusinessDaysMs(1, base);
        it.notified = false;
        await chrome.storage.local.set({ rpItems });
        toast("Snoozed +1 business day");
        render();
      });

      const snooze3 = document.createElement("button");
      snooze3.className = "btn btn-ghost btn-xs";
      snooze3.textContent = "+3d";
      snooze3.title = "Snooze +3 business days";
      snooze3.addEventListener("click", async () => {
        const base = new Date(Math.max(Date.now(), it.dueAt));
        it.dueAt = addBusinessDaysMs(3, base);
        it.notified = false;
        await chrome.storage.local.set({ rpItems });
        toast("Snoozed +3 business days");
        render();
      });

      const ok = document.createElement("button");
      ok.className = "btn btn-ghost btn-xs";
      ok.textContent = "✓";
      ok.title = "Mark completed";
      ok.addEventListener("click", async () => {
        it.status = "done";
        it.completedAt = Date.now();
        await chrome.storage.local.set({ rpItems });
        toast("Loop closed!");
        render();
      });

      actions.append(cp, snooze1, snooze3, ok);
    } else {
      const reopen = document.createElement("button");
      reopen.className = "btn btn-xs";
      reopen.textContent = "Reopen";
      reopen.addEventListener("click", async () => {
        it.status = "waiting";
        it.dueAt = addBusinessDaysMs(2);
        it.notified = false;
        await chrome.storage.local.set({ rpItems });
        toast("Moved back to Active (+2d)");
        render();
      });
      actions.appendChild(reopen);
    }

    const del = document.createElement("button");
    del.className = "btn btn-ghost btn-xs";
    del.textContent = "×";
    del.title = "Delete";
    del.addEventListener("click", async () => {
      await chrome.storage.local.set({ rpItems: rpItems.filter((x) => x.id !== it.id) });
      toast("Removed");
      render();
    });
    actions.appendChild(del);

    row.append(info, actions);
    list.appendChild(row);
  });
}

document.querySelectorAll("#tabFilter .seg-btn").forEach((b) => {
  b.addEventListener("click", () => {
    currentFilter = b.dataset.tab;
    document.querySelectorAll("#tabFilter .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
    render();
  });
});

$("rDays").addEventListener("change", () => {
  const isCustom = $("rDays").value === "custom";
  $("customDateRow").style.display = isCustom ? "flex" : "none";
  if (isCustom && !$("rDate").value) {
    $("rDate").value = toLocalDateInput(addBusinessDaysMs(3));
  }
});

$("extractTabBtn").addEventListener("click", () => extractActiveTabMeta(true));

$("clearFormBtn").addEventListener("click", () => {
  $("rName").value = "";
  $("rSub").value = "";
  $("rDays").value = "3";
  $("customDateRow").style.display = "none";
  toast("Form cleared");
});

$("clearDoneBtn").addEventListener("click", async () => {
  const { rpItems = [] } = await chrome.storage.local.get("rpItems");
  await chrome.storage.local.set({ rpItems: rpItems.filter((i) => i.status !== "done") });
  toast("Cleared completed items");
  render();
});

$("clearAllBtn").addEventListener("click", async () => {
  const btn = $("clearAllBtn");
  if (!confirmClearAll) {
    confirmClearAll = true;
    btn.textContent = "Confirm?";
    btn.classList.add("btn-danger");
    clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      confirmClearAll = false;
      btn.textContent = "Clear All";
      btn.classList.remove("btn-danger");
    }, 3000);
    return;
  }
  confirmClearAll = false;
  clearTimeout(confirmTimer);
  btn.textContent = "Clear All";
  btn.classList.remove("btn-danger");
  await chrome.storage.local.set({ rpItems: [] });
  toast("All follow-ups cleared");
  render();
});

$("addBtn").addEventListener("click", async () => {
  const recipient = $("rName").value.trim() || "Contact";
  const subject = $("rSub").value.trim();
  if (!subject) {
    toast("Enter subject");
    return;
  }

  let dueAt;
  if ($("rDays").value === "custom") {
    const val = $("rDate").value;
    if (!val) {
      toast("Pick a follow-up date");
      return;
    }
    const [y, m, d] = val.split("-").map(Number);
    dueAt = new Date(y, m - 1, d, 9, 0, 0, 0).getTime();
  } else {
    dueAt = addBusinessDaysMs(Number($("rDays").value));
  }

  const { rpItems = [] } = await chrome.storage.local.get("rpItems");
  rpItems.unshift({
    id: "rp_" + Date.now(),
    recipient,
    subject,
    url: activeUrl,
    dueAt,
    notified: false,
    status: "waiting"
  });
  await chrome.storage.local.set({ rpItems });
  $("rName").value = "";
  toast("Follow-up scheduled!");
  render();
});

(async () => {
  await extractActiveTabMeta(false);
  await render();
})();
