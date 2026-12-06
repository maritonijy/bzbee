const embeddedData = [{"name":"Chores","items":[{"text":"Laundry","done":true}]},{"name":"OJT – Tasks","items":[{"text":"TMS","done":false},{"text":"Inventory","done":true}]},{"name":"Business Intelligence (BI)","due":"November 20","items":[{"text":"Financial Performance Analysis Dashboard","done":false},{"text":"Research Paper and Documentation","done":false},{"text":"PowerPoint Presentation and Script","done":false},{"text":"Video Presentation","done":false}]},{"name":"Popular Culture","due":"November 18","items":[{"text":"Essay 5 (Yellow Pad)","done":false}]},{"name":"Capstone – Manuscript","items":[{"text":"Chapter 1 Revision","done":false},{"text":"Chapter 2 Revision","done":false},{"text":"Chapter 3 Revision","done":false},{"text":"Data Gathering","done":false},{"text":"Survey and F2F Interview (Muntinlupa Colleges and HEIs)","done":false},{"text":"Survey and F2F Interview (Senior High School Students, at least 3 high schools in Muntinlupa)","done":false},{"text":"Manuscript – Printing and Book Bind","done":false}]},{"name":"Capstone – System Development","items":[{"text":"User Management Module","done":false},{"text":"Student Profile Management Module","done":false},{"text":"Student Assessment Module","done":false},{"text":"Academic Performance Analysis Module","done":false},{"text":"Interest and Skills Assessment Module","done":false},{"text":"Analytics and Evaluation Module","done":false},{"text":"College Program Recommendation Module","done":false},{"text":"Institutional Information Management Module","done":false},{"text":"Personalized Assessment Report Module","done":false},{"text":"Institutional Analytics and Recommendation Report Module","done":false},{"text":"Dashboard and Data Visualization Module","done":false},{"text":"Report Generation and Export Module","done":false},{"text":"System Administration Module","done":false}]},{"name":"Capstone – Evaluation and Checking","items":[{"text":"System Evaluation for Students","done":false},{"text":"System Evaluation for IT Experts","done":false},{"text":"System Checking (On or Before November 23)","done":false},{"text":"Manuscript and Research Paper Checking (On or Before November 23)","done":false}]},{"name":"Exam Reviewers","due":"Before the First Week of December","items":[{"text":"Popular Culture","done":false},{"text":"Information Security (InfoSec)","done":false},{"text":"Business Intelligence (BI)","done":false},{"text":"Ethics","done":false}]},{"name":"OJT – Requirements","due":"November 20","items":[{"text":"Letter of Acceptance","done":false},{"text":"Memorandum of Agreement (MOA)","done":false},{"text":"Training Program","done":false},{"text":"Notarization of MOA","done":false}]}];

const KEY = "todo-checklist-fixed-v2";
const SETTINGS_KEY = "todo-checklist-settings-v1";
const ACTIVITY_KEY = "todo-checklist-activity-v1";
const REMINDER_KEY = "todo-checklist-reminders-v1";
const SUPABASE_URL = "https://ixvpbrtuaithpplmycno.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4dnBicnR1YWl0aHBwbG15Y25vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMTc4ODEsImV4cCI6MjExMTc5Mzg4MX0.c8iTGpKxFdq2ZHCsjgRHP9oObIWmJ8DxVNT01UaEb1s";
const SUPABASE_TABLE = "task_data";
const state = { data: [], filter: "all", query: "", view: "home", collapsed: new Set(), editing: null, editingGroup: null, dragIndex: null, calendarMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1), calendarSelectedDate: "" };
const $ = id => document.getElementById(id);
const supabaseClient = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const settings = loadSettings();
let activityLog = loadActivityLog();
let reminderKeys = loadReminderKeys();
let cloudUser = null;
let cloudReady = false;
let cloudSyncTimer = null;

function readStored(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    return fallback;
  }
}

function loadSettings() {
  const saved = readStored(SETTINGS_KEY, {});
  const reminderDays = [0, 1, 3, 7].includes(Number(saved.reminderDays)) ? Number(saved.reminderDays) : 3;
  return {
    reminderDays: reminderDays,
    reminderTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.reminderTime) ? saved.reminderTime : "09:00",
    browserNotifications: Boolean(saved.browserNotifications),
    alarm: Boolean(saved.alarm)
  };
}

function loadActivityLog() {
  const saved = readStored(ACTIVITY_KEY, []);
  return Array.isArray(saved) ? saved.filter(item => item && item.message && item.timestamp).slice(0, 100) : [];
}

function loadReminderKeys() {
  const saved = readStored(REMINDER_KEY, {});
  return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
}

function persistSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (error) {}
}

function persistActivityLog() {
  try { localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activityLog)); } catch (error) {}
}

function persistReminderKeys() {
  try { localStorage.setItem(REMINDER_KEY, JSON.stringify(reminderKeys)); } catch (error) {}
}

function formatPhilippinesDateTime(value) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
    hour12: true
  }).format(new Date(value));
}

function updateNotificationBadge() {
  const badge = $("notificationBadge");
  if (!badge) return;
  const unread = activityLog.filter(item => !item.read).length;
  badge.hidden = unread === 0;
  badge.textContent = unread > 99 ? "99+" : String(unread);
}

function addActivity(message) {
  activityLog.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    message: message,
    timestamp: new Date().toISOString(),
    read: false
  });
  activityLog = activityLog.slice(0, 100);
  persistActivityLog();
  updateNotificationBadge();
}

function renderNotifications() {
  const list = $("notificationList");
  list.innerHTML = "";
  if (!activityLog.length) {
    const empty = document.createElement("div");
    empty.className = "notification-empty";
    empty.textContent = "No notifications yet.";
    list.append(empty);
    return;
  }
  activityLog.forEach(item => {
    const entry = document.createElement("article");
    entry.className = "notification-item" + (item.read ? "" : " unread");
    const message = document.createElement("p");
    message.textContent = item.message;
    const timestamp = document.createElement("time");
    timestamp.dateTime = item.timestamp;
    timestamp.textContent = formatPhilippinesDateTime(item.timestamp);
    entry.append(message, timestamp);
    list.append(entry);
  });
}

function getDueDateText(group) {
  return [group.due, group.dueAt ? formatPhilippinesDateTime(group.dueAt) : ""].filter(Boolean).join(" · ");
}

function getReminderTimestamp(group) {
  if (!group.dueAt) return null;
  const due = new Date(group.dueAt);
  if (Number.isNaN(due.getTime())) return null;
  const reminder = new Date(due);
  reminder.setDate(reminder.getDate() - settings.reminderDays);
  const [hours, minutes] = settings.reminderTime.split(":").map(Number);
  reminder.setHours(hours, minutes, 0, 0);
  return { reminder: reminder.getTime(), due: due.getTime() };
}

function sendBrowserNotification(group, dueText) {
  if (!settings.browserNotifications || !("Notification" in window) || Notification.permission !== "granted") return;
  new Notification("Task reminder", { body: group.name + " is due " + dueText + "." });
}

function playReminderAlarm() {
  if (!settings.alarm) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.5);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.5);
  } catch (error) {}
}

function checkDueReminders() {
  const now = Date.now();
  state.data.forEach(group => {
    if (group.archived || (group.items.length && group.items.every(item => item.done))) return;
    const schedule = getReminderTimestamp(group);
    if (!schedule || schedule.due < now || schedule.reminder > now) return;
    const reminderId = group.name + "|" + group.dueAt + "|" + settings.reminderDays + "|" + settings.reminderTime;
    if (reminderKeys[reminderId]) return;
    reminderKeys[reminderId] = new Date().toISOString();
    persistReminderKeys();
    const dueText = formatPhilippinesDateTime(group.dueAt);
    addActivity("Reminder: " + group.name + " is due " + dueText + ".");
    sendBrowserNotification(group, dueText);
    playReminderAlarm();
  });
}

function normalize(groups) {
  return (Array.isArray(groups) ? groups : []).map(group => ({
    name: String(group && group.name || "Untitled list"),
    due: group && group.due ? String(group.due) : "",
    dueAt: group && group.dueAt ? String(group.dueAt) : "",
    archived: Boolean(group && group.archived),
    items: (Array.isArray(group && group.items) ? group.items : []).map(item => ({
      text: String(typeof item === "string" ? item : (item && (item.text || item.name) || "")),
      done: typeof item === "string" ? false : Boolean(item && item.done)
    })).filter(item => item.text.trim())
  }));
}

function loadData() {
  try {
    const saved = localStorage.getItem(KEY);
    return normalize(saved ? JSON.parse(saved) : embeddedData);
  } catch (error) {
    return normalize(embeddedData);
  }
}

function setSyncStatus(message, error) {
  const status = $("syncStatus");
  if (!status) return;
  status.textContent = message;
  status.style.color = error ? "var(--danger)" : "";
}

async function syncCloudData() {
  if (!cloudReady || !cloudUser) return;
  const { error } = await supabaseClient.from(SUPABASE_TABLE).upsert({
    user_id: cloudUser.id,
    data: state.data,
    updated_at: new Date().toISOString()
  }, { onConflict: "user_id" });
  if (error) throw error;
  setSyncStatus("Cloud sync on");
}

function queueCloudSync() {
  if (!cloudReady) return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    syncCloudData().catch(() => setSyncStatus("Cloud sync unavailable", true));
  }, 300);
}

async function initializeCloudSync() {
  if (!supabaseClient) {
    setSyncStatus("Local data · Supabase library unavailable", true);
    return;
  }
  setSyncStatus("Connecting to cloud…");
  try {
    let { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
    if (sessionError) throw sessionError;
    let session = sessionData && sessionData.session;
    if (!session) {
      const result = await supabaseClient.auth.signInAnonymously();
      if (result.error) throw result.error;
      session = result.data && result.data.session;
    }
    if (!session || !session.user) throw new Error("No Supabase user session was created.");
    cloudUser = session.user;

    const result = await supabaseClient.from(SUPABASE_TABLE).select("data").eq("user_id", cloudUser.id).maybeSingle();
    if (result.error) throw result.error;
    cloudReady = true;
    if (result.data && Array.isArray(result.data.data)) {
      state.data = normalize(result.data.data);
      try { localStorage.setItem(KEY, JSON.stringify(state.data)); } catch (error) {}
      render();
      updateNotificationBadge();
      checkDueReminders();
    } else {
      await syncCloudData();
    }
    setSyncStatus("Cloud sync on");
  } catch (error) {
    cloudReady = false;
    const message = String(error && error.message || "");
    const normalizedMessage = message.toLowerCase();
    const status = normalizedMessage.includes("anonymous")
      ? "Enable anonymous sign-ins in Supabase"
      : normalizedMessage.includes("relation") || normalizedMessage.includes("schema cache")
        ? "Run supabase-schema.sql in Supabase"
        : normalizedMessage.includes("fetch")
          ? "Cloud unavailable · check your connection"
          : "Local data · cloud unavailable";
    setSyncStatus(status, true);
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state.data)); } catch (error) {}
  queueCloudSync();
  render();
}

function makeButton(label, className, title) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className || "icon-button";
  button.textContent = label;
  button.title = title || label;
  button.setAttribute("aria-label", title || label);
  return button;
}

function makeActionMenu(label, actions) {
  const details = document.createElement("details");
  details.className = "action-menu";
  const summary = document.createElement("summary");
  summary.className = "icon-button menu-trigger";
  summary.textContent = "⋯";
  summary.title = label;
  summary.setAttribute("aria-label", label);
  const panel = document.createElement("div");
  panel.className = "action-menu-panel";
  actions.forEach(action => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action.label;
    if (action.danger) button.className = "danger";
    button.addEventListener("click", () => {
      details.open = false;
      action.onClick();
    });
    panel.append(button);
  });
  details.append(summary, panel);
  return details;
}

function getTotals() {
  const items = state.data.filter(group => !group.archived).flatMap(group => group.items);
  const completed = items.filter(item => item.done).length;
  return { total: items.length, completed: completed, remaining: items.length - completed };
}

function isTodayOrOverdue(group) {
  if (!group.dueAt) return false;
  const due = new Date(group.dueAt);
  if (Number.isNaN(due.getTime())) return false;
  const now = new Date();
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return due <= now || dueDay.getTime() === today.getTime();
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function getCalendarDueDate(group) {
  let date = group.dueAt ? new Date(group.dueAt) : null;
  if ((!date || Number.isNaN(date.getTime())) && group.due && /^[A-Za-z]+\\s+\\d{1,2}(?:,\\s*\\d{4})?$/i.test(group.due)) {
    date = new Date(group.due + (/,\\s*\\d{4}$/i.test(group.due) ? "" : " " + new Date().getFullYear()));
  }
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

function getCalendarEvents() {
  return state.data
    .map((group, groupIndex) => ({ group: group, groupIndex: groupIndex, date: getCalendarDueDate(group) }))
    .filter(item => item.date && !item.group.archived);
}

function calendarDateLabel(date) {
  return new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric", year: "numeric" }).format(date);
}

function renderCalendarAgendaItem(item, includeDate) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "calendar-agenda-item";
  const todayKey = formatDateKey(new Date());
  if (formatDateKey(item.date) < todayKey) button.classList.add("overdue");
  const name = document.createElement("strong");
  name.textContent = item.group.name;
  const detail = document.createElement("span");
  const completed = item.group.items.filter(task => task.done).length;
  detail.textContent = (includeDate ? calendarDateLabel(item.date) + " Â· " : "") + completed + "/" + item.group.items.length;
  button.append(name, detail);
  button.addEventListener("click", () => {
    state.calendarSelectedDate = formatDateKey(item.date);
    state.calendarMonth = new Date(item.date.getFullYear(), item.date.getMonth(), 1);
    renderCalendar();
  });
  return button;
}

function renderCalendar() {
  const month = state.calendarMonth;
  const monthKey = month.getFullYear() + "-" + String(month.getMonth() + 1).padStart(2, "0");
  if (!state.calendarSelectedDate || !state.calendarSelectedDate.startsWith(monthKey)) {
    const now = new Date();
    const selectedDate = now.getFullYear() === month.getFullYear() && now.getMonth() === month.getMonth()
      ? now
      : new Date(month.getFullYear(), month.getMonth(), 1);
    state.calendarSelectedDate = formatDateKey(selectedDate);
  }
  $("calendarHeading").textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(month);
  const grid = $("calendarGrid");
  grid.innerHTML = "";
  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(label => {
    const heading = document.createElement("span");
    heading.className = "calendar-weekday";
    heading.setAttribute("role", "columnheader");
    heading.textContent = label;
    grid.append(heading);
  });
  const events = getCalendarEvents();
  const eventCounts = new Map();
  events.forEach(item => {
    const key = formatDateKey(item.date);
    eventCounts.set(key, (eventCounts.get(key) || 0) + 1);
  });
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  for (let blank = 0; blank < firstDay.getDay(); blank += 1) {
    const empty = document.createElement("span");
    empty.className = "calendar-empty";
    empty.setAttribute("role", "gridcell");
    grid.append(empty);
  }
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const todayKey = formatDateKey(new Date());
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(month.getFullYear(), month.getMonth(), day);
    const key = formatDateKey(date);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day" + (key === state.calendarSelectedDate ? " selected" : "") + (key === todayKey ? " today" : "");
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-label", calendarDateLabel(date) + (eventCounts.get(key) ? ", " + eventCounts.get(key) + " task list" : ""));
    const number = document.createElement("span");
    number.className = "calendar-day-number";
    number.textContent = String(day);
    button.append(number);
    if (eventCounts.get(key)) {
      const count = document.createElement("span");
      count.className = "calendar-day-count";
      count.textContent = String(eventCounts.get(key));
      button.append(count);
    }
    button.addEventListener("click", () => {
      state.calendarSelectedDate = key;
      renderCalendar();
    });
    grid.append(button);
  }

  const selectedTasks = $("calendarSelectedTasks");
  selectedTasks.innerHTML = "";
  const selectedEvents = events.filter(item => formatDateKey(item.date) === state.calendarSelectedDate);
  if (!selectedEvents.length) {
    const empty = document.createElement("p");
    empty.className = "calendar-empty-message";
    empty.textContent = "No task lists scheduled for " + calendarDateLabel(new Date(state.calendarSelectedDate + "T00:00:00")) + ".";
    selectedTasks.append(empty);
  } else {
    const list = document.createElement("div");
    list.className = "calendar-agenda-list";
    selectedEvents.forEach(item => list.append(renderCalendarAgendaItem(item, false)));
    selectedTasks.append(list);
  }

  const upcoming = $("upcomingDeadlines");
  upcoming.innerHTML = "";
  const upcomingEvents = events.sort((left, right) => left.date - right.date).slice(0, 12);
  if (!upcomingEvents.length) {
    const empty = document.createElement("p");
    empty.className = "calendar-empty-message";
    empty.textContent = "No upcoming deadlines yet.";
    upcoming.append(empty);
  } else {
    const list = document.createElement("div");
    list.className = "calendar-agenda-list";
    upcomingEvents.forEach(item => list.append(renderCalendarAgendaItem(item, true)));
    upcoming.append(list);
  }
}

function renderMobileHome() {
  const listRoot = $("mobileListCards");
  const taskRoot = $("mobileTaskCards");
  listRoot.innerHTML = "";
  taskRoot.innerHTML = "";
  const lists = state.data.filter(group => !group.archived).slice(0, 2);
  if (!lists.length) {
    const empty = document.createElement("p");
    empty.className = "mobile-empty-task";
    empty.textContent = "No lists yet.";
    listRoot.append(empty);
  } else {
    lists.forEach(group => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "mobile-list-card";
      const icon = document.createElement("span");
      icon.className = "mobile-list-icon";
      icon.textContent = "▣";
      const name = document.createElement("strong");
      name.textContent = group.name;
      const count = document.createElement("small");
      count.textContent = group.items.length + (group.items.length === 1 ? " task" : " tasks");
      card.append(icon, name, count);
      card.addEventListener("click", () => setAppView("lists"));
      listRoot.append(card);
    });
  }

  const tasks = state.data
    .filter(group => !group.archived)
    .flatMap(group => group.items.map(item => ({ item: item, group: group })))
    .filter(pair => !pair.item.done)
    .slice(0, 3);
  if (!tasks.length) {
    const empty = document.createElement("p");
    empty.className = "mobile-empty-task";
    empty.textContent = "You’re all caught up.";
    taskRoot.append(empty);
  } else {
    tasks.forEach(pair => {
      const row = document.createElement("div");
      row.className = "mobile-task-row";
      const check = document.createElement("button");
      check.type = "button";
      check.className = "mobile-task-check";
      check.setAttribute("aria-label", "Mark " + pair.item.text + " as complete");
      check.setAttribute("aria-pressed", String(pair.item.done));
      check.addEventListener("click", () => {
        pair.item.done = true;
        addActivity("Successfully completed the task: " + pair.item.text);
        save();
      });
      const label = document.createElement("span");
      label.className = "mobile-task-label";
      label.textContent = pair.item.text;
      row.append(check, label);
      taskRoot.append(row);
    });
  }
}

function matches(item, group) {
  const query = state.query.trim().toLowerCase();
  const textMatch = !query || item.text.toLowerCase().includes(query) || group.name.toLowerCase().includes(query);
  const archiveMatch = state.filter === "archived" ? group.archived : !group.archived;
  const todayMatch = state.filter === "today" ? isTodayOrOverdue(group) : true;
  const filterMatch = state.filter === "all" || state.filter === "archived" || state.filter === "today" || (state.filter === "done" ? item.done : !item.done);
  return textMatch && archiveMatch && todayMatch && filterMatch;
}

function renderGroup(group, groupIndex) {
  const archiveFilterMatch = state.filter === "archived" ? group.archived : !group.archived;
  const todayFilterMatch = state.filter === "today" ? isTodayOrOverdue(group) : true;
  if (!archiveFilterMatch || !todayFilterMatch) return null;
  const visibleItems = group.items.map((item, itemIndex) => ({ item: item, itemIndex: itemIndex })).filter(pair => matches(pair.item, group));
  const showArchivedEmptyGroup = state.filter === "archived" && group.archived && !state.query;
  if ((state.query || state.filter !== "all") && !visibleItems.length && !showArchivedEmptyGroup) return null;

  const section = document.createElement("section");
  section.className = "group" + (state.collapsed.has(groupIndex) ? " collapsed" : "");
  section.dataset.groupIndex = String(groupIndex);
  section.addEventListener("dragstart", event => {
    state.dragIndex = groupIndex;
    section.classList.add("is-dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(groupIndex));
  });
  section.addEventListener("dragover", event => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const midpoint = section.getBoundingClientRect().top + section.getBoundingClientRect().height / 2;
    section.classList.toggle("drop-before", event.clientY < midpoint);
    section.classList.toggle("drop-after", event.clientY >= midpoint);
  });
  section.addEventListener("dragleave", event => {
    if (!section.contains(event.relatedTarget)) section.classList.remove("drop-before", "drop-after");
  });
  section.addEventListener("drop", event => {
    event.preventDefault();
    const from = state.dragIndex;
    if (from === null || from === groupIndex) return;
    const midpoint = section.getBoundingClientRect().top + section.getBoundingClientRect().height / 2;
    const after = event.clientY >= midpoint;
    let target = groupIndex + (after ? 1 : 0);
    if (from < target) target -= 1;
    const moved = state.data.splice(from, 1)[0];
    state.data.splice(target, 0, moved);
    state.dragIndex = null;
    state.collapsed.clear();
    save();
  });
  section.addEventListener("dragend", () => {
    state.dragIndex = null;
    render();
  });
  const completed = group.items.filter(item => item.done).length;
  const header = document.createElement("div");
  header.className = "group-header";

  const dragHandle = document.createElement("span");
  dragHandle.className = "drag-handle";
  dragHandle.draggable = true;
  dragHandle.textContent = "⋮⋮";
  dragHandle.title = "Drag to reorder this list";
  dragHandle.setAttribute("aria-label", "Drag to reorder this list");

  const titleButton = document.createElement("button");
  titleButton.className = "group-title-button";
  titleButton.type = "button";
  titleButton.setAttribute("aria-expanded", String(!state.collapsed.has(groupIndex)));
  titleButton.addEventListener("click", () => {
    if (state.collapsed.has(groupIndex)) state.collapsed.delete(groupIndex);
    else state.collapsed.add(groupIndex);
    render();
  });
  const chevron = document.createElement("span");
  chevron.className = "chevron";
  chevron.textContent = "⌄";
  const heading = document.createElement("h2");
  heading.textContent = group.name;
  titleButton.append(chevron, heading);

  const meta = document.createElement("div");
  meta.className = "group-meta";
  const pill = document.createElement("span");
  pill.className = "pill";
  pill.textContent = completed + "/" + group.items.length;
  const groupActions = document.createElement("div");
  groupActions.className = "group-actions";
  const menu = makeActionMenu("More actions for " + group.name, [
    { label: "Edit", onClick: () => openGroupDialog("edit", groupIndex) },
    { label: group.archived ? "Unarchive" : "Archive", onClick: () => {
      group.archived = !group.archived;
      state.collapsed.delete(groupIndex);
      addActivity((group.archived ? "Successfully archived: " : "Successfully unarchived: ") + group.name);
      save();
    } },
    { label: "Delete list", danger: true, onClick: () => {
      const message = group.items.length
        ? "Delete the list \"" + group.name + "\" and its " + group.items.length + " task(s)?"
        : "Delete the empty list \"" + group.name + "\"?";
      if (confirm(message)) {
        addActivity("Successfully deleted: " + group.name);
        state.data.splice(groupIndex, 1);
        state.collapsed.clear();
        save();
      }
    } }
  ]);
  groupActions.append(menu);
  const titleArea = document.createElement("div");
  titleArea.className = "group-title-area";
  titleArea.append(dragHandle, titleButton);
  meta.append(pill, groupActions);
  header.append(titleArea, meta);
  section.append(header);

  const dueText = getDueDateText(group);
  if (dueText) {
    const due = document.createElement("p");
    due.className = "due";
    due.textContent = "Due: " + dueText;
    section.append(due);
  }

  if (!state.collapsed.has(groupIndex)) {
    const list = document.createElement("div");
    list.className = "task-list";
    visibleItems.forEach(pair => {
      const item = pair.item;
      const itemIndex = pair.itemIndex;
      const row = document.createElement("div");
      row.className = "task" + (item.done ? " done" : "");

      const checkLabel = document.createElement("label");
      checkLabel.className = "task-check";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = item.done;
      checkbox.setAttribute("aria-label", "Mark " + item.text + " as " + (item.done ? "not complete" : "complete"));
      checkbox.addEventListener("change", () => {
        item.done = checkbox.checked;
        addActivity(item.done ? "Successfully completed the task: " + item.text : "Marked the task as not done: " + item.text);
        save();
      });
      checkLabel.append(checkbox);

      const content = document.createElement("div");
      content.className = "task-content";
      const label = document.createElement("span");
      label.className = "task-label";
      label.textContent = item.text;
      content.append(label);

      const actions = document.createElement("div");
      actions.className = "task-actions";
      actions.append(makeActionMenu("More actions for " + item.text, [
        { label: "Edit subtask", onClick: () => openEditDialog(groupIndex, itemIndex) },
        { label: "Delete subtask", danger: true, onClick: () => {
          if (confirm("Delete \"" + item.text + "\"?")) {
            addActivity("Successfully deleted the task: " + item.text);
            group.items.splice(itemIndex, 1);
            save();
          }
        } }
      ]));
      row.append(checkLabel, content, actions);
      list.append(row);
    });
    section.append(list);

    const footer = document.createElement("div");
    footer.className = "group-footer";
    const subtaskForm = document.createElement("form");
    subtaskForm.className = "subtask-form";
    const subtaskInput = document.createElement("input");
    subtaskInput.type = "text";
    subtaskInput.maxLength = 180;
    subtaskInput.placeholder = "Add a subtask to this main task";
    subtaskInput.setAttribute("aria-label", "Add a subtask to " + group.name);
    const subtaskButton = document.createElement("button");
    subtaskButton.className = "button ghost";
    subtaskButton.type = "submit";
    subtaskButton.textContent = "+ Add subtask";
    subtaskForm.addEventListener("submit", event => {
      event.preventDefault();
      const text = subtaskInput.value.trim();
      if (!text) return;
      group.items.push({ text: text, done: false });
      subtaskInput.value = "";
      addActivity("Successfully added the task: " + text);
      save();
      requestAnimationFrame(() => subtaskInput.focus());
    });
    subtaskForm.append(subtaskInput, subtaskButton);
    footer.append(subtaskForm);
    section.append(footer);
  }
  return section;
}

function render() {
  const totals = getTotals();
  const percent = totals.total ? Math.round(totals.completed / totals.total * 100) : 0;
  $("count").textContent = totals.completed + "/" + totals.total;
  $("count").dataset.mobileValue = (totals.total ? Math.round(totals.completed / totals.total * 100) : 0) + "%";
  $("percent").textContent = percent + "% completed";
  $("remaining").textContent = totals.remaining + " remaining";
  $("completedStat").textContent = totals.completed;
  $("activeStat").textContent = totals.remaining;
  $("groupStat").textContent = state.data.filter(group => !group.archived).length;
  $("fill").style.width = percent + "%";
  $("progressHeading").textContent = percent === 100 ? "Everything is complete" : percent > 0 ? "You’re making progress" : "Ready when you are";

  $("mobileProgressCaption").textContent = totals.completed + " of " + totals.total + " tasks completed. " + (percent === 100 ? "Great work!" : "Keep going!");
  renderMobileHome();

  const root = $("groups");
  root.innerHTML = "";
  let visible = 0;
  state.data.forEach((group, groupIndex) => {
    const section = renderGroup(group, groupIndex);
    if (section) { root.append(section); visible += 1; }
  });
  if (!visible) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const title = document.createElement("strong");
    title.textContent = state.query ? "No matching tasks" : state.filter === "done" ? "Nothing completed yet" : "You’re all caught up";
    const message = document.createElement("span");
    if (state.filter === "archived") title.textContent = "No archived lists";
    if (state.filter === "today") title.textContent = "No tasks for today";
    message.textContent = state.query ? "Try a different search term." : "Add a new task whenever something comes up.";
    if (state.filter === "archived") message.textContent = "Archived lists will appear here.";
    if (state.filter === "today") message.textContent = "Add a due date and time to see tasks here.";
    empty.append(title, message);
    root.append(empty);
  }
  renderCalendar();
}

function openEditDialog(groupIndex, itemIndex) {
  state.editing = { groupIndex: groupIndex, itemIndex: itemIndex };
  $("dialogInput").value = state.data[groupIndex].items[itemIndex].text;
  const dialog = $("taskDialog");
  if (typeof dialog.showModal === "function") dialog.showModal();
  else {
    const value = prompt("Edit task:", $("dialogInput").value);
    if (value && value.trim()) {
      state.data[groupIndex].items[itemIndex].text = value.trim();
      save();
    }
    state.editing = null;
  }
  requestAnimationFrame(() => $("dialogInput").focus());
}

function openGroupDialog(mode, groupIndex) {
  state.editingGroup = { mode: mode, groupIndex: groupIndex };
  const editing = mode === "edit";
  const group = editing ? state.data[groupIndex] : { name: "", due: "", dueAt: "" };
  $("groupDialogTitle").textContent = editing ? "Edit main task list" : "Add main task list";
  $("groupDialogDescription").textContent = editing
    ? "Update the name or note for this list."
    : "Create a list for a project, subject, routine, or anything else you want to track.";
  $("groupDialogSave").textContent = editing ? "Save list" : "Create list";
  $("groupNameInput").value = group.name;
  $("groupDueInput").value = group.due || "";
  $("groupDueDateInput").value = group.dueAt || "";
  const dialog = $("groupDialog");
  if (typeof dialog.showModal === "function") dialog.showModal();
  else {
    const name = prompt("Main task list name:", group.name);
    if (name && name.trim()) {
      if (editing) {
        group.name = name.trim();
      } else {
        state.data.push({ name: name.trim(), due: "", items: [] });
      }
      save();
    }
    state.editingGroup = null;
  }
  requestAnimationFrame(() => $("groupNameInput").focus());
}

function downloadBlob(contents, name, type) {
  const url = URL.createObjectURL(new Blob([contents], { type: type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (character === '"') {
      if (quoted && next === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter(currentRow => currentRow.some(value => value.trim() !== ""));
}

function normalizeCSVHeader(header) {
  return String(header).replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function findCSVColumn(headers, names) {
  for (const name of names) {
    const index = headers.indexOf(name);
    if (index >= 0) return index;
  }
  return -1;
}

function parseStatusValue(value, rowNumber) {
  const normalized = String(value || "").trim().toLowerCase();
  const doneValues = ["true", "yes", "1", "x", "done", "completed", "complete", "finished"];
  const notDoneValues = ["", "false", "no", "0", "not done", "pending", "todo"];
  if (doneValues.includes(normalized)) return true;
  if (notDoneValues.includes(normalized)) return false;
  throw new Error("Invalid status on CSV row " + rowNumber + ': "' + String(value).trim() + '". Use Done, Completed, Complete, Finished, Not done, Pending, To do, true, yes, 1, x, false, no, or 0.');
}

function importCSV(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) throw new Error("The CSV needs a header row and at least one task row.");
  const headers = rows.shift().map(normalizeCSVHeader);
  const mainTaskIndex = findCSVColumn(headers, ["main_task", "task"]);
  if (mainTaskIndex < 0) throw new Error("The CSV must include a Task column, such as main_task or task.");
  const subtaskIndex = findCSVColumn(headers, ["sub_task", "subtask"]);
  const dueIndex = findCSVColumn(headers, ["due", "deadline", "date"]);
  const statusIndex = findCSVColumn(headers, ["status", "completed", "done"]);
  let mainTasksAdded = 0;
  let subtasksAdded = 0;

  const parsedRows = rows.map((row, index) => {
    const rowNumber = index + 2;
    const mainTask = String(row[mainTaskIndex] || "").trim();
    const subtask = subtaskIndex >= 0 ? String(row[subtaskIndex] || "").trim() : "";
    const due = dueIndex >= 0 ? String(row[dueIndex] || "").trim() : "";
    const done = statusIndex >= 0 ? parseStatusValue(row[statusIndex], rowNumber) : false;
    return { mainTask: mainTask, subtask: subtask, due: due, done: done };
  });

  parsedRows.forEach(({ mainTask, subtask, due, done }) => {
    if (!mainTask) return;
    let group = state.data.find(item => item.name.toLowerCase() === mainTask.toLowerCase());
    if (!group) {
      group = { name: mainTask, due: due, dueAt: "", items: [] };
      state.data.push(group);
      mainTasksAdded += 1;
    } else if (!group.due && due) {
      group.due = due;
    }
    if (subtask && !group.items.some(item => item.text.toLowerCase() === subtask.toLowerCase())) {
      group.items.push({ text: subtask, done: done });
      subtasksAdded += 1;
    }
  });

  if (!mainTasksAdded && !subtasksAdded) throw new Error("No usable task rows were found.");
  return { mainTasksAdded: mainTasksAdded, subtasksAdded: subtasksAdded };
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function buildReportHTML() {
  const totals = getTotals();
  const percent = totals.total ? Math.round(totals.completed / totals.total * 100) : 0;
  const reportDate = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "short" }).format(new Date());
  const groups = state.data.map(group => {
    const completed = group.items.filter(item => item.done).length;
    const dueText = getDueDateText(group);
    const items = group.items.length
      ? group.items.map(item =>
        '<li class="' + (item.done ? "done" : "") + '">' +
          '<span class="status">' + (item.done ? "✓" : "○") + '</span>' +
          '<span class="text">' + escapeHTML(item.text) + '</span>' +
        '</li>'
      ).join("")
      : '<li class="empty">No subtasks yet.</li>';
    return '<section class="group">' +
      '<div class="group-head"><h2>' + escapeHTML(group.name) + '</h2><span class="count">' + completed + "/" + group.items.length + '</span></div>' +
      (dueText ? '<p class="due">Due: ' + escapeHTML(dueText) + '</p>' : "") +
      '<ul>' + items + '</ul>' +
    '</section>';
  }).join("");

  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>My To-Do Report</title>' +
    '<style>' +
    '@page{size:A4;margin:16mm}*{box-sizing:border-box}body{margin:0;color:#17202a;background:#fff;font:14px/1.45 Arial,sans-serif}' +
    '.report-head{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #39b873;padding-bottom:14px;margin-bottom:18px}' +
    'h1{margin:0 0 4px;font-size:28px}h2{margin:0;font-size:17px}.muted{color:#667085;font-size:12px}' +
    '.summary{display:flex;gap:10px;margin-bottom:20px}.summary-card{min-width:110px;padding:10px 12px;border:1px solid #d6dce5;border-radius:9px}' +
    '.summary-card strong{display:block;font-size:18px}.summary-card span{color:#667085;font-size:12px}' +
    '.group{break-inside:avoid;border:1px solid #d6dce5;border-radius:12px;margin:0 0 12px;padding:13px 15px}' +
    '.group-head{display:flex;justify-content:space-between;gap:15px;align-items:center}.count{padding:4px 8px;border-radius:99px;background:#eaf7ef;color:#167346;font-size:12px;font-weight:bold}' +
    '.due{margin:5px 0 7px;color:#667085;font-size:12px}ul{list-style:none;margin:7px 0 0;padding:0}li{display:flex;gap:8px;border-top:1px solid #edf0f3;padding:7px 0}li:first-child{border-top:0}.status{width:18px;color:#167346;font-weight:bold}.done .text{color:#8993a1;text-decoration:line-through}.empty{color:#8993a1;font-style:italic}' +
    '.instruction{margin-top:20px;color:#667085;font-size:12px}@media print{.no-print{display:none}}' +
    '</style></head><body>' +
    '<header class="report-head"><div><h1>My To-Do Report</h1><div class="muted">Generated ' + escapeHTML(reportDate) + '</div></div><div class="muted">Personal checklist</div></header>' +
    '<section class="summary">' +
      '<div class="summary-card"><strong>' + totals.completed + "/" + totals.total + '</strong><span>completed</span></div>' +
      '<div class="summary-card"><strong>' + percent + '%</strong><span>progress</span></div>' +
      '<div class="summary-card"><strong>' + totals.remaining + '</strong><span>remaining</span></div>' +
      '<div class="summary-card"><strong>' + state.data.length + '</strong><span>main tasks</span></div>' +
    '</section>' +
    groups +
    '<p class="instruction no-print">In the print dialog, choose “Save as PDF” to download this report.</p>' +
    '</body></html>';
}

$("quickAddForm").addEventListener("submit", event => {
  event.preventDefault();
  const input = $("mainTaskInput");
  const text = input.value.trim();
  if (!text) return;
  const due = $("mainTaskDueInput").value.trim();
  const dueAt = $("mainTaskDueDateInput").value;
  state.data.push({ name: text, due: due, dueAt: dueAt, items: [] });
  input.value = "";
  $("mainTaskDueInput").value = "";
  $("mainTaskDueDateInput").value = "";
  addActivity("Successfully added the main task: " + text);
  save();
  document.body.dataset.mobileAdd = "false";
  input.focus();
});

$("mobileListsViewAll").addEventListener("click", () => setAppView("lists"));
$("mobileTasksViewAll").addEventListener("click", () => setAppView("lists"));
$("mobileQuickAddButton").addEventListener("click", () => {
  const opening = document.body.dataset.mobileAdd !== "true";
  document.body.dataset.mobileAdd = String(opening);
  if (opening) requestAnimationFrame(() => {
    $("quickAddPanel").scrollIntoView({ behavior: "smooth", block: "start" });
    $("mainTaskInput").focus();
  });
});

$("searchInput").addEventListener("input", event => { state.query = event.target.value; render(); });
function setTaskFilter(filter) {
  state.view = "home";
  document.body.dataset.view = "home";
  state.filter = filter;
  document.querySelectorAll("[data-filter]").forEach(item => item.classList.toggle("active", item.dataset.filter === filter));
  document.querySelectorAll("[data-mobile-nav]").forEach(item => item.removeAttribute("aria-current"));
  const mobileNav = document.querySelector('[data-mobile-nav="home"]');
  if (mobileNav) mobileNav.setAttribute("aria-current", "page");
  render();
}
function setAppView(view) {
  state.view = view;
  document.body.dataset.view = view;
  if (view !== "home") document.body.dataset.mobileAdd = "false";
  document.querySelectorAll("[data-mobile-nav]").forEach(item => item.removeAttribute("aria-current"));
  const activeNav = document.querySelector('[data-mobile-nav="' + (view === "home" ? "home" : view === "calendar" ? "calendar" : "lists") + '"]');
  if (activeNav) activeNav.setAttribute("aria-current", "page");
  if (view === "lists") {
    state.filter = "all";
    document.querySelectorAll("[data-filter]").forEach(item => item.classList.toggle("active", item.dataset.filter === "all"));
  }
  render();
  if (view === "lists") requestAnimationFrame(() => $("groups").scrollIntoView({ behavior: "smooth", block: "start" }));
  if (view === "calendar") requestAnimationFrame(() => $("calendarHeading").focus?.());
}
document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click", () => setTaskFilter(button.dataset.filter)));
document.querySelectorAll("[data-mobile-nav]").forEach(button => button.addEventListener("click", () => {
  const destination = button.dataset.mobileNav;
  if (destination === "settings") {
    openSettingsDialog();
    return;
  }
  if (destination === "calendar") {
    setAppView("calendar");
    return;
  }
  if (destination === "lists") {
    setAppView("lists");
    return;
  }
  setAppView("home");
  setTaskFilter("all");
  window.scrollTo({ top: 0, behavior: "smooth" });
}));
$("calendarPrevious").addEventListener("click", () => {
  state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() - 1, 1);
  state.calendarSelectedDate = "";
  renderCalendar();
});
$("calendarNext").addEventListener("click", () => {
  state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() + 1, 1);
  state.calendarSelectedDate = "";
  renderCalendar();
});
document.addEventListener("click", event => {
  document.querySelectorAll("details.action-menu[open]").forEach(menu => {
    if (!menu.contains(event.target)) menu.open = false;
  });
});

$("import").addEventListener("click", () => {
  $("csvFile").value = "";
  $("importStatus").textContent = "";
  $("importStatus").classList.remove("error");
  $("continueToFile").textContent = "Continue to Select File";
  $("continueToFile").type = "button";
  $("continueToFile").dataset.ready = "false";
  $("importDialog").showModal();
  requestAnimationFrame(() => $("continueToFile").focus());
});

$("continueToFile").addEventListener("click", () => {
  if ($("continueToFile").dataset.ready === "true") {
    $("importForm").requestSubmit();
    return;
  }
  $("continueToFile").textContent = "Import tasks";
  $("continueToFile").dataset.ready = "true";
  $("csvFile").focus();
});

$("downloadTemplate").addEventListener("click", () => {
  const template = "task,sub_task,due,status\r\n" +
    "School Project,Research topic,Friday,false\r\n" +
    "School Project,Write outline,,true\r\n" +
    "Personal,,Sunday,false\r\n";
  downloadBlob(template, "to-do-import-template.csv", "text/csv;charset=utf-8");
});

$("importDialogCancel").addEventListener("click", () => $("importDialog").close("cancel"));
$("importForm").addEventListener("submit", async event => {
  event.preventDefault();
  const file = $("csvFile").files[0];
  const status = $("importStatus");
  status.classList.remove("error");
  if (!file) {
    status.classList.add("error");
    status.textContent = "Choose a CSV file first.";
    return;
  }
  try {
    const result = importCSV(await file.text());
    save();
    addActivity("Successfully imported " + result.mainTasksAdded + " main task(s) and " + result.subtasksAdded + " subtask(s).");
    status.textContent = "Imported " + result.mainTasksAdded + " main task(s) and " + result.subtasksAdded + " subtask(s).";
    setTimeout(() => $("importDialog").close("import"), 450);
  } catch (error) {
    status.classList.add("error");
    status.textContent = error.message;
  }
});

function openSettingsDialog() {
  $("reminderDaysInput").value = String(settings.reminderDays);
  $("reminderTimeInput").value = settings.reminderTime;
  $("browserNotificationsInput").checked = settings.browserNotifications;
  $("alarmInput").checked = settings.alarm;
  $("settingsStatus").textContent = "";
  $("settingsStatus").classList.remove("error");
  $("settingsDialog").showModal();
  requestAnimationFrame(() => $("reminderDaysInput").focus());
}

$("settings").addEventListener("click", openSettingsDialog);
$("settingsCancel").addEventListener("click", () => $("settingsDialog").close("cancel"));
$("settingsForm").addEventListener("submit", async event => {
  event.preventDefault();
  const status = $("settingsStatus");
  status.classList.remove("error");
  const browserNotifications = $("browserNotificationsInput").checked;
  if (browserNotifications) {
    if (!("Notification" in window)) {
      status.classList.add("error");
      status.textContent = "Browser notifications are not supported on this device.";
      return;
    }
    try {
      if (Notification.permission === "default") await Notification.requestPermission();
    } catch (error) {
      status.classList.add("error");
      status.textContent = "Browser notification permission is unavailable here.";
      $("browserNotificationsInput").checked = false;
      return;
    }
    if (Notification.permission !== "granted") {
      status.classList.add("error");
      status.textContent = "Notification permission was not granted.";
      $("browserNotificationsInput").checked = false;
      return;
    }
  }
  settings.reminderDays = Number($("reminderDaysInput").value);
  settings.reminderTime = $("reminderTimeInput").value || "09:00";
  settings.browserNotifications = browserNotifications;
  settings.alarm = $("alarmInput").checked;
  persistSettings();
  addActivity("Successfully updated notification settings.");
  $("settingsDialog").close("save");
  checkDueReminders();
});

$("notifications").addEventListener("click", () => {
  activityLog.forEach(item => { item.read = true; });
  persistActivityLog();
  updateNotificationBadge();
  renderNotifications();
  $("notificationsDialog").showModal();
});
$("notificationsClose").addEventListener("click", () => $("notificationsDialog").close("close"));

$("download").addEventListener("click", () => {
  const reportWindow = window.open("", "_blank");
  if (!reportWindow) {
    alert("Please allow pop-ups to create the PDF report.");
    return;
  }
  reportWindow.document.open();
  reportWindow.document.write(buildReportHTML());
  reportWindow.document.close();
  reportWindow.focus();
  setTimeout(() => reportWindow.print(), 250);
});

$("dialogCancel").addEventListener("click", () => $("taskDialog").close("cancel"));
$("taskForm").addEventListener("submit", event => {
  event.preventDefault();
  const value = $("dialogInput").value.trim();
  if (value && state.editing) {
    const previous = state.data[state.editing.groupIndex].items[state.editing.itemIndex].text;
    state.data[state.editing.groupIndex].items[state.editing.itemIndex].text = value;
    addActivity("Successfully edited the task: " + previous + " → " + value);
    state.editing = null;
    $("taskDialog").close("save");
    save();
  }
});

$("groupDialogCancel").addEventListener("click", () => {
  state.editingGroup = null;
  $("groupDialog").close("cancel");
});
$("groupForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("groupNameInput").value.trim();
  const due = $("groupDueInput").value.trim();
  const dueAt = $("groupDueDateInput").value;
  if (!name || !state.editingGroup) return;
  if (state.editingGroup.mode === "edit") {
    const group = state.data[state.editingGroup.groupIndex];
    const previous = group.name;
    group.name = name;
    group.due = due;
    group.dueAt = dueAt;
    addActivity("Successfully edited the list: " + previous);
  } else {
    state.data.push({ name: name, due: due, dueAt: dueAt, items: [] });
    addActivity("Successfully added the main task: " + name);
  }
  state.editingGroup = null;
  $("groupDialog").close("save");
  save();
});

const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
$("todayLabel").textContent = today + " · Keep the important things moving.";
$("mobileDate").textContent = today;
document.body.dataset.view = "home";
state.data = loadData();
render();
updateNotificationBadge();
checkDueReminders();
initializeCloudSync();
setInterval(checkDueReminders, 60000);




