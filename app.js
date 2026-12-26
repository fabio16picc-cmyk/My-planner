const cfg = window.MY_PLANNER_CONFIG || {};
const supabaseUrl = (cfg.supabaseUrl || "").trim();
const supabaseKey = (cfg.supabaseAnonKey || cfg.supabasePublishableKey || "").trim();
const vapidPublicKey = (cfg.vapidPublicKey || "").trim();

const sdkLoaded = Boolean(window.supabase && typeof window.supabase.createClient === "function");
const configured = Boolean(
  supabaseUrl &&
  supabaseKey &&
  !supabaseUrl.includes("INSERISCI") &&
  !supabaseKey.includes("INSERISCI") &&
  sdkLoaded
);

const client = configured ? window.supabase.createClient(supabaseUrl, supabaseKey) : null;

const $ = id => document.getElementById(id);
let currentUser = null;
let tasks = [];
let notes = [];
let selectedDate = new Date();
let weekStart = mondayOf(new Date());
let activeNoteId = null;
let taskFilter = "all";
let editingTaskId = null;

const seedTasks = [
  ["Iscrizione Erasmus","2026-12-26","10:30","Personale"],
  ["Allenamento Fortnite: mouse e tastiera","2026-12-26","15:00","Fortnite"],
  ["My Happy Marriage","2026-12-26","21:30","Anime"],
  ["Palestra: allenamento generale e tecnica","2026-12-27","15:00","Palestra"],
  ["Fortnite: pratica con mouse e tastiera","2026-12-27","17:00","Fortnite"],
  ["Code Geass","2026-12-27","21:30","Anime"],
  ["Studio del trading — teoria","2026-12-28","10:30","Trading"],
  ["Fortnite: mira e costruzioni","2026-12-28","15:30","Fortnite"],
  ["Cyberpunk 2077","2026-12-28","17:00","Videogiochi"],
  ["Palestra: parte superiore del corpo","2026-12-29","15:00","Palestra"],
  ["Code Geass","2026-12-29","21:30","Anime"],
  ["Ghost of Tsushima","2026-12-29","22:30","Videogiochi"],
  ["Studio del trading — teoria","2026-12-30","10:30","Trading"],
  ["Fortnite: allenamento","2026-12-30","15:00","Fortnite"],
  ["Iniziare Black Clover","2026-12-30","17:00","Anime"],
  ["Tempo libero / Capodanno","2026-12-31","","Tempo libero"],
  ["Matematica: funzioni","2027-01-02","10:30","Studio"],
  ["Palestra: parte inferiore del corpo e core","2027-01-02","15:30","Palestra"],
  ["Love is War","2027-01-02","21:30","Anime"],
  ["Sci (se possibile)","2027-01-03","","Tempo libero"],
  ["Matematica: logaritmi","2027-01-04","10:30","Studio"],
  ["Informatica: compiti","2027-01-04","15:00","Studio"],
  ["Code Geass","2027-01-04","21:30","Anime"],
  ["Studio del trading — teoria","2027-01-05","10:30","Trading"],
  ["Palestra: parte superiore del corpo","2027-01-05","15:00","Palestra"],
  ["Ghost of Tsushima","2027-01-05","17:00","Videogiochi"],
  ["Love is War","2027-01-05","21:30","Anime"],
  ["Matematica: ripasso ed esercizi","2027-01-06","10:30","Studio"],
  ["Sistemi e reti: compiti","2027-01-06","15:00","Studio"]
];

function iso(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function dateFromISO(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function plusDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function formatDate(d, options = { weekday: "long", day: "numeric", month: "long" }) {
  return new Intl.DateTimeFormat("it-IT", options).format(d);
}
function mondayOf(d) {
  const x = new Date(d);
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  x.setHours(0, 0, 0, 0);
  return x;
}
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}
function setMessage(id, msg) {
  const el = $(id);
  if (el) el.textContent = msg;
}

function showAuth() {
  $("authView").classList.remove("hidden");
  $("appView").classList.add("hidden");
}
function showApp() {
  $("authView").classList.add("hidden");
  $("appView").classList.remove("hidden");
}

async function signIn(email, password) {
  if (!client) {
    if (!supabaseUrl || !supabaseKey) {
      setMessage("authMessage", "Errore: config.js non caricato o vuoto.");
    } else if (!sdkLoaded) {
      setMessage("authMessage", "Errore: libreria Supabase (CDN) non caricata sull'iPhone.");
    } else {
      setMessage("authMessage", "Configura prima URL e chiave pubblica di Supabase in config.js.");
    }
    return;
  }
  const cleanEmail = (email || "").trim();
  if (!cleanEmail || !password) {
    setMessage("authMessage", "Inserisci sia email che password.");
    return;
  }
  setMessage("authMessage", "Accesso in corso...");
  const { data, error } = await client.auth.signInWithPassword({ email: cleanEmail, password });
  if (error) throw error;
  setMessage("authMessage", "");
  currentUser = data.user;
  await loadData();
  showApp();
  renderAll();
}

async function signUp(email, password) {
  if (!client) {
    if (!supabaseUrl || !supabaseKey) {
      setMessage("authMessage", "Errore: config.js non caricato o vuoto.");
    } else if (!sdkLoaded) {
      setMessage("authMessage", "Errore: libreria Supabase (CDN) non caricata sull'iPhone.");
    } else {
      setMessage("authMessage", "Configura prima URL e chiave pubblica di Supabase in config.js.");
    }
    return;
  }
  const cleanEmail = (email || "").trim();
  if (!cleanEmail || !password) {
    setMessage("authMessage", "Inserisci sia email che password.");
    return;
  }
  setMessage("authMessage", "Registrazione in corso...");
  const { data, error } = await client.auth.signUp({ email: cleanEmail, password });
  if (error) throw error;
  if (data.session) {
    setMessage("authMessage", "");
    currentUser = data.user;
    await loadData();
    showApp();
    renderAll();
  } else {
    setMessage("authMessage", "Account creato. Controlla la tua email per confermare la registrazione.");
  }
}

async function loadData() {
  $("syncLabel").textContent = "Sincronizzazione…";
  const [taskResult, noteResult] = await Promise.all([
    client.from("tasks").select("*").order("date").order("time"),
    client.from("notes").select("*").order("updated_at", { ascending: false })
  ]);
  if (taskResult.error) throw taskResult.error;
  if (noteResult.error) throw noteResult.error;
  tasks = taskResult.data || [];
  notes = noteResult.data || [];
  if (tasks.length === 0) await seedInitialTasks();
  $("syncLabel").textContent = "Sincronizzato";
}

async function seedInitialTasks() {
  const rows = seedTasks.map(([title, date, time, category]) => ({
    user_id: currentUser.id,
    title,
    date,
    time: time || null,
    category,
    done: false,
    reminder_minutes: 10,
    reminder_sent: false
  }));
  const { data, error } = await client.from("tasks").insert(rows).select();
  if (error) throw error;
  tasks = data || [];
}

async function saveTask(row, id = null) {
  let query;
  if (id) {
    query = client.from("tasks").update(row).eq("id", id).select().single();
  } else {
    query = client.from("tasks").insert({ ...row, user_id: currentUser.id }).select().single();
  }
  const { data, error } = await query;
  if (error) throw error;
  if (id) tasks = tasks.map(t => (t.id === id ? data : t));
  else tasks.push(data);
  renderAll();
}

async function toggleTask(task, done) {
  const { data, error } = await client.from("tasks").update({ done }).eq("id", task.id).select().single();
  if (error) {
    alert("Non è stato possibile aggiornare l'attività: " + error.message);
    return;
  }
  tasks = tasks.map(t => (t.id === task.id ? data : t));
  renderAll();
}

async function deleteTask(id) {
  if (!confirm("Vuoi eliminare questa attività?")) return;
  const { error } = await client.from("tasks").delete().eq("id", id);
  if (error) {
    alert(error.message);
    return;
  }
  tasks = tasks.filter(t => t.id !== id);
  renderAll();
}

async function saveNote(event) {
  event.preventDefault();
  const title = $("noteTitle").value.trim() || "Nota senza titolo";
  const body = $("noteBody").value;
  let result;
  if (activeNoteId) {
    result = await client
      .from("notes")
      .update({ title, body, updated_at: new Date().toISOString() })
      .eq("id", activeNoteId)
      .select()
      .single();
  } else {
    result = await client.from("notes").insert({ user_id: currentUser.id, title, body }).select().single();
  }
  if (result.error) {
    alert("Errore nel salvataggio: " + result.error.message);
    return;
  }
  if (activeNoteId) notes = notes.map(n => (n.id === activeNoteId ? result.data : n));
  else notes.unshift(result.data);
  activeNoteId = result.data.id;
  renderNotes();
  $("noteStatus").textContent = "Salvato online";
}

function newNote() {
  activeNoteId = null;
  $("noteTitle").value = "";
  $("noteBody").value = "";
  $("noteStatus").textContent = "Nuova nota";
  renderNotes();
}

function selectNote(note) {
  activeNoteId = note.id;
  $("noteTitle").value = note.title;
  $("noteBody").value = note.body || "";
  $("noteStatus").textContent = "Modifica la nota e salva";
  renderNotes();
}

function renderNotes() {
  $("notesList").innerHTML = notes
    .map(n => `<button class="note-item ${n.id === activeNoteId ? "selected" : ""}" data-note="${n.id}"><strong>${safeText(n.title)}</strong><small>${formatDate(new Date(n.updated_at || n.created_at), { day: "numeric", month: "short" })}</small></button>`)
    .join("") || '<div class="empty-state">Non hai ancora creato note.</div>';
  document.querySelectorAll("[data-note]").forEach(b =>
    b.addEventListener("click", () => selectNote(notes.find(n => n.id === b.dataset.note)))
  );
}

function renderWeek() {
  const days = Array.from({ length: 7 }, (_, i) => plusDays(weekStart, i));
  $("weekRange").textContent = `${formatDate(days[0], { day: "numeric", month: "short" })} – ${formatDate(days[6], { day: "numeric", month: "short" })}`;
  $("weekStrip").innerHTML = days
    .map(d => {
      const key = iso(d);
      const has = tasks.some(t => t.date === key);
      const isToday = key === iso(new Date());
      return `<button class="day-card ${key === iso(selectedDate) ? "selected" : ""} ${isToday ? "today" : ""}" data-day="${key}"><span class="day-name">${formatDate(d, { weekday: "short" }).replace(".", "")}</span><strong>${d.getDate()}</strong>${has ? '<div class="day-dot"></div>' : ""}</button>`;
    })
    .join("");
  document.querySelectorAll("[data-day]").forEach(b =>
    b.addEventListener("click", () => {
      selectedDate = dateFromISO(b.dataset.day);
      renderWeek();
    })
  );
  $("selectedDateTitle").textContent = formatDate(selectedDate);
  const dayTasks = tasks.filter(t => t.date === iso(selectedDate)).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  $("dayTasks").innerHTML = dayTasks.length
    ? dayTasks.map(taskHTML).join("")
    : '<div class="empty-state">Nessuna attività programmata. Goditi un po’ di tempo libero.</div>';
  attachTaskEvents("dayTasks");
}

function taskHTML(t) {
  return `<article class="task-card ${t.done ? "done" : ""}"><input class="task-check" type="checkbox" data-toggle="${t.id}" ${t.done ? "checked" : ""} aria-label="Segna come completata"><div class="task-info"><strong>${safeText(t.title)}</strong><small>${t.time ? safeText(t.time) + " · " : ""}${safeText(t.date)}</small></div><span class="category">${safeText(t.category || "Personale")}</span><button class="delete-task" data-delete="${t.id}" title="Elimina">×</button></article>`;
}

function attachTaskEvents(container) {
  document.querySelectorAll(`#${container} [data-toggle]`).forEach(el =>
    el.addEventListener("change", () => {
      const t = tasks.find(x => x.id === el.dataset.toggle);
      if (t) toggleTask(t, el.checked);
    })
  );
  document.querySelectorAll(`#${container} [data-delete]`).forEach(el =>
    el.addEventListener("click", () => deleteTask(el.dataset.delete))
  );
}

function renderAllTasks() {
  const list = tasks
    .filter(t => taskFilter === "all" || (taskFilter === "open" && !t.done) || (taskFilter === "done" && t.done))
    .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  $("allTasks").innerHTML = list.length
    ? list.map(taskHTML).join("")
    : '<div class="empty-state">Nessuna attività in questa categoria.</div>';
  attachTaskEvents("allTasks");
}

function renderProgress() {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  $("progressNumber").textContent = pct + "%";
  $("progressRing").style.background = `conic-gradient(#8ebaff ${pct * 3.6}deg,#202e4c 0deg)`;
  $("welcomeTitle").textContent = `Hai completato ${done} attività`;
  $("welcomeSub").textContent = total ? `${total - done} ancora da fare. Procedi con calma.` : "Aggiungi la tua prima attività.";
  $("todayLabel").textContent = formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
}

function renderNotesAndProgress() {
  renderNotes();
  renderProgress();
}
function renderAll() {
  renderWeek();
  renderAllTasks();
  renderNotesAndProgress();
}

function openTaskDialog() {
  editingTaskId = null;
  $("taskForm").reset();
  $("taskDate").value = iso(selectedDate);
  $("taskDialogTitle").textContent = "Nuova attività";
  setMessage("taskMessage", "");
  $("taskDialog").showModal();
}

async function handleTaskSubmit(event) {
  event.preventDefault();
  const row = {
    title: $("taskTitle").value.trim(),
    date: $("taskDate").value,
    time: $("taskTime").value || null,
    category: $("taskCategory").value,
    done: false,
    reminder_minutes: Number($("taskReminder").value || 10),
    reminder_sent: false
  };
  try {
    await saveTask(row, editingTaskId);
    $("taskDialog").close();
  } catch (e) {
    setMessage("taskMessage", e.message);
  }
}

function switchTab(tab) {
  document.querySelectorAll(".tab-panel").forEach(el => el.classList.add("hidden"));
  $(tab + "Tab").classList.remove("hidden");
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  $("pageTitle").innerHTML = ({
    week: 'La tua settimana<span class="accent">.</span>',
    tasks: 'Tutte le attività<span class="accent">.</span>',
    notes: 'Le tue note<span class="accent">.</span>'
  })[tab];
}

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
  if (!vapidPublicKey || vapidPublicKey.includes("INCOLLA")) {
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
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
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

function init() {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  $("authForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      await signIn($("email").value, $("password").value);
    } catch (err) {
      setMessage("authMessage", err.message);
    }
  });

  $("signupBtn")?.addEventListener("click", async () => {
    try {
      await signUp($("email").value, $("password").value);
    } catch (err) {
      setMessage("authMessage", err.message);
    }
  });

  $("logoutBtn")?.addEventListener("click", async () => {
    if (client) await client.auth.signOut();
    currentUser = null;
    showAuth();
  });

  document.querySelectorAll(".nav-item").forEach(b =>
    b.addEventListener("click", () => switchTab(b.dataset.tab))
  );

  $("prevWeek")?.addEventListener("click", () => {
    weekStart = plusDays(weekStart, -7);
    selectedDate = plusDays(selectedDate, -7);
    renderWeek();
  });
  $("nextWeek")?.addEventListener("click", () => {
    weekStart = plusDays(weekStart, 7);
    selectedDate = plusDays(selectedDate, 7);
    renderWeek();
  });

  $("addTaskBtn")?.addEventListener("click", openTaskDialog);
  $("addTaskBtn2")?.addEventListener("click", openTaskDialog);
  $("closeTaskDialog")?.addEventListener("click", () => $("taskDialog").close());
  $("cancelTask")?.addEventListener("click", () => $("taskDialog").close());
  $("taskForm")?.addEventListener("submit", handleTaskSubmit);

  $("newNoteBtn")?.addEventListener("click", newNote);
  $("noteEditor")?.addEventListener("submit", saveNote);
  $("notifyBtn")?.addEventListener("click", enableNotifications);

  document.querySelectorAll(".filter-chip").forEach(b =>
    b.addEventListener("click", () => {
      taskFilter = b.dataset.filter;
      document.querySelectorAll(".filter-chip").forEach(x => x.classList.toggle("selected", x === b));
      renderAllTasks();
    })
  );

  if (!configured) {
    if (!supabaseUrl || !supabaseKey) {
      setMessage("authMessage", "Errore: config.js non caricato o vuoto.");
    } else if (!sdkLoaded) {
      setMessage("authMessage", "Errore: libreria Supabase (CDN) non caricata sull'iPhone.");
    } else {
      setMessage("authMessage", "Configura prima Supabase: controlla supabaseUrl e supabaseAnonKey in config.js.");
    }
    return;
  }

  client.auth.getSession().then(async ({ data }) => {
    if (data.session) {
      currentUser = data.session.user;
      try {
        await loadData();
        showApp();
        renderAll();
      } catch (e) {
        setMessage("authMessage", e.message);
      }
    }
  });

  client.auth.onAuthStateChange(async (_event, session) => {
    if (session && !currentUser) {
      currentUser = session.user;
      try {
        await loadData();
        showApp();
        renderAll();
      } catch (e) {
        console.error(e);
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", init);
