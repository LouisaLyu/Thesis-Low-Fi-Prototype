const categories = ["Opening", "Explore", "Reflect"];
const guides = [
  { title: "When a returning client arrives", terms: "opening welcome return client check in prep" },
  { title: "When an interpretation feels off", terms: "explore client feels unsure doubt disagree confused" },
  { title: "When the client is ready to wrap up", terms: "reflect takeaway closing finish next steps" },
];
const clients = [
  { name: "Maya Chen", history: [
    { title: "Preparing for a job change", date: "Nov 24", notes: ["Maya wants to understand what a typical week at the new job might look like."], takeaway: "Learn what the role is like day to day.", follow: "Ask the hiring manager what a typical week looks like." },
    { title: "What makes work feel creative", date: "Oct 28", notes: [], takeaway: "Having time to draw matters to Maya.", follow: "" },
  ] },
  { name: "Jordan Lee", history: [
    { title: "A change in routine", date: "Nov 19", notes: [], takeaway: "Make space for one small change this week.", follow: "" },
  ] },
];
const sampleNote = "Occasional late nights are okay. Maya wants to protect time for drawing.";
const recentNotes = clients.flatMap(client => client.history.flatMap(reading =>
  reading.notes.map(text => ({ client, text }))
));
const app = document.querySelector("#app");
const appointments = [
  { client: 0, date: "2026-12-09", time: "14:00" },
  { client: 1, date: "2026-12-11", time: "10:00" },
  { client: 0, date: "2026-12-14", time: "13:30" },
  { client: 1, date: "2026-12-15", time: "11:00" },
  { client: 0, date: "2026-12-17", time: "15:00" },
  { client: 1, date: "2026-12-21", time: "09:30" },
];
let calendarMonth = "2026-12";
let selectedDate = "";
const state = { mode: app.dataset.mode, view: "Home", client: 0, phase: 0, category: "All", article: 0, guideSearch: "", clientSearch: "", clientSortAscending: true, active: null, feedback: "" };
const dialog = document.querySelector("#dialog");
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const button = (label, action, value = "", primary = false) => `<button class="button ${primary ? "primary" : ""}" type="button" data-action="${action}" data-value="${escape(value)}">${escape(label)}</button>`;
const tab = (label, action, value, active) => `<button class="tab" type="button" data-action="${action}" data-value="${escape(value)}" aria-pressed="${active}">${escape(label)}</button>`;
const card = (title, subtitle, action, value, active = false) => `<button class="card" type="button" data-action="${action}" data-value="${escape(value)}" aria-pressed="${active}"><strong>${escape(title)}</strong><small>${escape(subtitle)}</small></button>`;
const lines = (widths = [100, 92, 72]) => `<div class="lines" role="img" aria-label="Guidance text placeholder">${widths.map(width => `<span style="width:${width}%"></span>`).join("")}</div>`;
const search = (label, form, value = "") => `<form class="search" data-form="${form}" role="search"><input type="search" name="query" aria-label="${escape(label)}" placeholder="${escape(label)}" value="${escape(value)}"><button class="button" aria-label="${escape(label)}">Search</button></form>`;
const lastFollow = client => client.history.find(reading => reading.follow)?.follow || "No follow-up recorded.";
const lastDate = client => client.history.length ? `Last reading · ${client.history[0].date}` : "No past readings";
const suggestion = () => `<section class="callout" aria-label="Suggested question"><strong>You might ask</strong>${lines([89, 59])}</section>`;
const guidanceText = index => `<div class="article"><p class="label">${categories[index]}</p><h2>${guides[index].title}</h2>${lines()}${lines([95, 81])}${suggestion()}<h3>Listen for</h3>${lines([95, 63])}</div>`;
const modalActions = (label, action = "") => `<div class="actions dialog-actions">${button("Cancel", "close")}<button class="button primary"${action ? ` data-action="${action}" type="button"` : ""}>${escape(label)}</button></div>`;

function home() {
  if (state.mode === "tablet") return tabletHome();
  return `<h1>Home</h1>
  <div class="columns home"><section class="panel stack"><h2>Find guidance</h2>${search("Search guidance", "guide-search")}
  <div class="tabs">${categories.map((name, index) => tab(name, "home-guide", index, index === 0)).join("")}</div><hr>
  <h3>${guides[0].title}</h3>${lines([97, 71])}<div>${button("Read full guidance", "home-guide", 0)}</div></section>
  ${appointmentCalendar()}</div>`;
}

function tabletHome() {
  return `<h1>Home</h1>
  <div class="columns home">
    <section class="panel stack">
      <div>${button("Add note", "add-client-note", "", true)}</div>
      <h2>Recent notes</h2>
      <ul class="recent-notes stack compact">${recentNotes.slice(0, 3).map(({ client, text }) =>
        `<li><strong>${escape(client.name)}</strong><p>${escape(text)}</p></li>`
      ).join("")}</ul>
    </section>
    <section class="panel spread"><h2>Recent clients</h2><div class="stack compact">${clients.slice(0, 3).map((client, index) => card(client.name, lastDate(client), "client", index)).join("")}</div>${button("View all clients", "navigate", "Clients")}</section>
  </div>`;
}

function addClientNote(selectedClient = 0) {
  showDialog("Add note", `<form class="stack" data-form="client-note">
    <label class="dialog-label">Client<select name="client" required>
      ${clients.map((client, index) => `<option value="${index}"${index === selectedClient ? " selected" : ""}>${escape(client.name)}</option>`).join("")}
    </select></label>
    <label class="dialog-label">Note<textarea name="note" required></textarea></label>
    ${modalActions("Save note")}
  </form>`);
}

function appointmentCalendar() {
  const first = new Date(calendarMonth + "-01T00:00:00");
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const monthLabel = first.toLocaleDateString("en-CA", { month: "long", year: "numeric" });
  const entries = appointments.filter(item => item.date.startsWith(calendarMonth + "-"));
  const selectedAppointments = entries.filter(item => item.date === selectedDate);
  const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const dates = Array.from({ length: lastDay }, (_, index) => {
    const day = index + 1;
    const date = calendarMonth + "-" + String(day).padStart(2, "0");
    const booked = entries.some(item => item.date === date);
    return `<button type="button" class="calendar-day${booked ? " calendar-booked" : ""}" data-action="calendar-day" data-value="${date}" aria-pressed="${date === selectedDate}" aria-label="${monthLabel}, day ${day}${booked ? ", appointment scheduled" : ""}">${day}</button>`;
  }).join("");
  return `<section class="panel stack"><h2>Client appointments</h2>
    <div class="title-row calendar-heading">
      <button class="button" type="button" data-action="calendar-month" data-value="-1" aria-label="Previous month">‹</button>
      <h3>${monthLabel}</h3>
      <button class="button" type="button" data-action="calendar-month" data-value="1" aria-label="Next month">›</button>
    </div>
    <div class="calendar-grid" aria-label="${monthLabel}">
      ${weekdays.map(day => `<strong>${day}</strong>`).join("")}
      ${'<span aria-hidden="true"></span>'.repeat(first.getDay())}${dates}
    </div>
    ${selectedAppointments.length ? `<ul class="appointment-list" aria-label="Appointments for selected day">${selectedAppointments.map(({ client, time }) => `<li>
      <strong>${escape(clients[client].name)}</strong>
      <time class="muted" datetime="${escape(time)}">${escape(time)}</time>
      <button class="appointment-edit" type="button" aria-label="Edit appointment" disabled>✎</button>
    </li>`).join("")}</ul>` : ""}
    <div>${button("Create Appointment", "create-appointment", "", true)}</div>
  </section>`;
}

function createAppointment() {
  showDialog("Create Appointment", `<form class="stack" data-form="appointment">
    <label class="dialog-label">Client<select name="appointment-client" required>
      ${clients.map((client, index) => `<option value="${index}">${escape(client.name)}</option>`).join("")}
    </select></label>
    <label class="dialog-label">Date<input type="date" name="appointment-date" required></label>
    <label class="dialog-label">Time<input type="time" name="appointment-time" required></label>
    ${modalActions("Create Appointment")}
  </form>`);
}

function matchingGuides() {
  const words = state.guideSearch.toLowerCase().split(/\s+/).filter(Boolean);
  return guides.flatMap((guide, index) => {
    const allText = `${guide.title} ${guide.terms}`.toLowerCase();
    return (state.category === "All" || state.category === categories[index]) && words.every(word => allText.includes(word)) ? [index] : [];
  });
}

function library() {
  const matches = matchingGuides();
  const selected = matches.includes(state.article) ? state.article : matches[0];
  return `<h1>Guidance Library</h1><div class="columns"><section class="panel stack" aria-label="Find an article">
  ${search("Search guidance", "guide-search", state.guideSearch)}<div class="tabs">${["All", ...categories].map(label => tab(label, "category", label, state.category === label)).join("")}</div>
  ${state.guideSearch ? `<p class="muted" role="status">${matches.length} ${matches.length === 1 ? "result" : "results"}</p>` : ""}
  ${matches.map(index => card(guides[index].title, categories[index], "article", index, selected === index)).join("")}
  </section><article class="panel">${selected === undefined ? "<p>No guidance found. Try another search.</p>" : guidanceText(selected)}</article></div>`;
}

function clientList() {
  const current = clients[state.client];
  const matching = clients.map((client, index) => ({ client, index })).filter(({ client }) => client.name.toLowerCase().includes(state.clientSearch.toLowerCase()));
  const showSort = state.mode === "website";
  if (showSort) {
    const direction = state.clientSortAscending ? 1 : -1;
    matching.sort((a, b) => direction * a.client.name.localeCompare(b.client.name, "en-CA", { sensitivity: "base" }));
  }
  return `<div class="heading"><h1>Clients</h1>${button("Add client", "add-client")}</div><div class="columns">
  <section class="panel stack">${search("Search clients", "client-search", state.clientSearch)}
  ${showSort ? `<div>${button(state.clientSortAscending ? "Sort A–Z" : "Sort Z–A", "sort-clients")}</div>` : ""}
  ${matching.map(({ client, index }) => card(client.name, lastDate(client), "client", index, index === state.client)).join("") || "<p>No clients found.</p>"}</section>
  <section class="panel stack"><div class="title-row"><h2>${escape(current.name)}</h2>${state.mode === "tablet" ? button("Add note", "add-client-note", state.client, true) : button("Start a reading", "start", state.client, true)}</div>
  <p class="status" role="status">${escape(state.feedback)}</p><div class="callout"><span class="label">Latest follow-up</span><p>${escape(lastFollow(current))}</p></div>
  <h3>Past readings</h3>${current.history.map((item, index) => card(item.title, item.date, "history", index)).join("") || "<p class='muted'>No past readings yet.</p>"}</section></div>`;
}

function workspace() {
  const reading = state.active;
  const client = clients[reading.client];
  return `<div class="heading"><div><h1>Reading with ${escape(client.name)}</h1><label class="question"><span class="label">Today’s question</span><input name="today-question" placeholder="Add the client’s question" value="${escape(reading.question)}"></label></div>${button("Finish reading", "finish", "", true)}</div>
  <div class="columns work"><section class="panel stack"><h2>Guidance</h2><div class="tabs">${categories.map((name, index) => tab(name, "phase", index, index === state.phase)).join("")}</div>
  ${search("Search guidance", "guide-search")}<hr><h2>${guides[state.phase].title}</h2>${lines([98, 85, 72])}${suggestion()}<div>${button("Read full guidance", "full")}</div></section>
  <aside class="panel spread work-notes"><h2>Client context</h2><div class="stack compact"><p class="label">Latest follow-up</p><p>${escape(lastFollow(client))}</p></div>
  <div>${button("View history", "client", reading.client)}</div><hr><h2>Session notes</h2>
  ${reading.notes.length ? `<div class="stack compact">${reading.notes.map((note, index) => card(note, "Edit note", "edit-note", index)).join("")}</div>` : "<p class='muted'>Ask the client before taking notes.</p>"}
  ${button("Add note", "add-note", "", state.mode === "tablet")}</aside></div>`;
}

function render() {
  app.className = `shell ${state.mode}`;
  const views = { Home: home, Guidance: library, Clients: clientList, Workspace: workspace };
  app.innerHTML = `<header class="top"><span class="brand">Reading Guide</span><nav aria-label="Main navigation">
    ${["Home", "Guidance", "Clients"].map(label => `<button type="button" class="tab" data-action="navigate" data-value="${label}"${state.view === label ? ' aria-current="page"' : ""}>${label}</button>`).join("")}</nav>
    ${state.active ? button("Return to reading", "navigate", "Workspace", true) : state.mode === "website" ? button("Start a reading", "choose", "", true) : ""}</header><main>${views[state.view]()}</main>`;
}

function showDialog(title, contents) {
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<div class="stack"><h2 id="dialog-title">${escape(title)}</h2>${contents}</div>`;
  dialog.showModal();
}

function chooseClient() {
  showDialog("Choose a client", `${search("Search clients", "choose-search")}<div class="stack compact" id="matches">${pickerResults("")}</div><div class="actions dialog-actions">${button("Cancel", "close")}</div>`);
}

function pickerResults(query) {
  return clients.map((client, index) => ({ client, index }))
    .filter(({ client }) => client.name.toLowerCase().includes(query.toLowerCase()))
    .map(({ client, index }) => card(client.name, lastDate(client), "start", index)).join("") || "<p>No clients found.</p>";
}

function editNote(index = null) {
  const editing = index !== null;
  const contents = editing ? state.active.notes[index] : "";
  showDialog(editing ? "Edit note" : "Add a note", `<form class="stack" data-form="note" data-index="${editing ? index : ""}">
  <p class="muted">Ask the client before saving notes.</p><label class="dialog-label">Session note<textarea name="note" required autofocus>${escape(contents)}</textarea></label>
  ${!editing && state.active.client === 0 ? `<div>${button("Use example note", "sample")}</div>` : ""}${modalActions("Save note")}</form>`);
}

function finish() {
  const notes = state.active.notes;
  showDialog("Finish reading", `<form class="stack" data-form="finish">
  <div class="callout"><h3>Session notes</h3>${notes.map(note => `<p>${escape(note)}</p>`).join("") || "<p>No notes were added.</p>"}</div>
  <label class="dialog-label">Takeaway<textarea name="takeaway" placeholder="Write the client’s main takeaway"></textarea></label>
  ${notes.length ? `<div>${button("Suggest a summary", "suggest")}</div><p id="summary-status" class="status" role="status"></p>` : ""}
  <label class="dialog-label">Follow-up (optional)<input name="follow" placeholder="What would they like to revisit?"></label>${modalActions("Save to client history")}</form>`);
}

function history(index) {
  const client = clients[state.client];
  const item = client.history[index];
  showDialog(item.title, `<p class="muted">${escape(client.name)} · ${escape(item.date)}</p>
  <h3>Takeaway</h3><p>${escape(item.takeaway || "No takeaway recorded.")}</p><h3>Follow-up</h3><p>${escape(item.follow || "No follow-up recorded.")}</p>
  <h3>Original notes</h3>${item.notes.map(note => `<p>${escape(note)}</p>`).join("") || "<p>No notes were added.</p>"}
  <div class="actions dialog-actions">${button("Back to client", "close")}</div>`);
}

document.addEventListener("click", event => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const { action, value } = target.dataset;
  switch (action) {
    case "navigate": state.view = value; state.feedback = ""; render(); break;
    case "choose": chooseClient(); break;
    case "create-appointment": createAppointment(); break;
    case "calendar-day":
      selectedDate = value;
      render();
      app.querySelector(`[data-action="calendar-day"][data-value="${value}"]`)?.focus();
      break;
    case "calendar-month": {
      const month = new Date(calendarMonth + "-01T00:00:00");
      month.setMonth(month.getMonth() + Number(value));
      calendarMonth = month.getFullYear() + "-" + String(month.getMonth() + 1).padStart(2, "0");
      selectedDate = "";
      render();
      app.querySelector(`[data-action="calendar-month"][data-value="${value}"]`)?.focus();
      break;
    }
    case "start":
      if (state.active) { state.view = "Workspace"; }
      else {
        state.active = { client: Number(value), question: Number(value) === 0 ? "Would the new job leave me enough time to draw?" : "", notes: [] };
        state.phase = 0;
        state.view = "Workspace";
      }
      dialog.close(); render(); break;
    case "client": state.client = Number(value); state.view = "Clients"; state.feedback = ""; render(); break;
    case "sort-clients":
      state.clientSortAscending = !state.clientSortAscending;
      render();
      app.querySelector('[data-action="sort-clients"]')?.focus();
      break;
    case "home-guide": state.view = "Guidance"; state.guideSearch = ""; state.category = categories[Number(value)]; state.article = Number(value); render(); break;
    case "category": state.category = value; render(); break;
    case "article": state.article = Number(value); render(); break;
    case "phase": state.phase = Number(value); render(); break;
    case "full": showDialog("Full guidance", `${guidanceText(state.phase)}<div class="actions dialog-actions">${button("Back to reading", "close")}</div>`); break;
    case "close": dialog.close(); break;
    case "add-note": editNote(); break;
    case "add-client-note": addClientNote(Number(value)); break;
    case "edit-note": editNote(Number(value)); break;
    case "sample": dialog.querySelector("[name=note]").value = sampleNote; break;
    case "finish": finish(); break;
    case "suggest": {
      const draft = state.active.notes.includes(sampleNote) ? "A predictable schedule would make it easier to keep drawing." : state.active.notes[0];
      dialog.querySelector("[name=takeaway]").value = draft;
      dialog.querySelector("#summary-status").textContent = "Example draft added. You can edit it before saving.";
      break;
    }
    case "history": history(Number(value)); break;
    case "add-client": showDialog("Add client", `<form class="stack" data-form="new-client"><label class="dialog-label">Client name<input name="client-name" required autofocus></label>${modalActions("Save client")}</form>`); break;
  }
});

document.addEventListener("input", event => {
  if (event.target.name === "today-question" && state.active) state.active.question = event.target.value;
});

document.addEventListener("submit", event => {
  const form = event.target;
  if (!form.dataset.form) return;
  event.preventDefault();
  const fields = new FormData(form);
  const value = name => String(fields.get(name) || "").trim();
  switch (form.dataset.form) {
    case "guide-search": state.guideSearch = value("query"); state.category = "All"; state.view = "Guidance"; break;
    case "client-search": state.clientSearch = value("query"); break;
    case "choose-search": dialog.querySelector("#matches").innerHTML = pickerResults(value("query")); return;
    case "appointment": {
      const client = Number(value("appointment-client"));
      const date = value("appointment-date");
      const time = value("appointment-time");
      if (!clients[client] || !date || !time) return;
      appointments.push({ client, date, time });
      appointments.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      calendarMonth = date.slice(0, -3);
      selectedDate = date;
      dialog.close();
      break;
    }
    case "client-note": {
      const clientIndex = value("client");
      const client = clients[Number(clientIndex)];
      const text = value("note");
      if (!clientIndex || !client || !text) return;
      recentNotes.unshift({ client, text });
      dialog.close();
      break;
    }
    case "note": {
      const text = value("note");
      if (!text) { form.elements.note.focus(); return; }
      if (form.dataset.index === "") state.active.notes.push(text);
      else state.active.notes[Number(form.dataset.index)] = text;
      dialog.close(); break;
    }
    case "finish": {
      const reading = state.active;
      const client = clients[reading.client];
      const title = reading.client === 0 ? "Making room for drawing" : "Reading with " + client.name;
      client.history.unshift({ title, date: "Dec 4", notes: reading.notes.slice(), takeaway: value("takeaway"), follow: value("follow") });
      if (state.mode === "tablet") recentNotes.unshift(...reading.notes.slice().reverse().map(text => ({ client, text })));
      state.client = reading.client; state.active = null; state.view = "Clients"; state.clientSearch = ""; state.feedback = "Reading saved.";
      dialog.close(); break;
    }
    case "new-client": {
      const name = value("client-name");
      if (!name) return;
      clients.push({ name, history: [] });
      state.client = clients.length - 1; state.view = "Clients"; state.clientSearch = ""; state.feedback = "Client added.";
      dialog.close(); break;
    }
  }
  render();
});

render();
