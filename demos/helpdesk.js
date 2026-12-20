"use strict";

const key = "portfolio-helpdesk-v1";
const samples = [
  [1048, "Classroom projector has no signal", "The instructor display in Room A204 loses the HDMI signal when a laptop is connected.", "High", "Open", "Unassigned"],
  [1047, "New staff member needs shared drive access", "Grant Finance read access to the month-end reporting folder after manager approval.", "Medium", "In progress", "Maya Chen"],
  [1046, "Library printer shows an offline status", "The north-floor printer is powered on. The service queue shows it is unreachable.", "Medium", "Open", "Unassigned"],
  [1045, "Replace a damaged laptop charger", "Swap the 65W USB-C charger at the service counter. The laptop works on a spare.", "Low", "Resolved", "Jordan Lee"],
].map(([id, subject, description, priority, status, assignee]) => ({
  id, subject, description, priority, status, assignee,
  activity: status === "Open" ? ["Request received."] : ["Request received.", `Assigned to ${assignee}. Status set to ${status}.`],
}));

function readTickets() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {}
  return structuredClone(samples);
}

const byId = id => document.getElementById(id);
const ticketList = byId("tickets");
const search = byId("search");
const statusFilter = byId("filter-status");
const priorityFilter = byId("filter-priority");
const statusMessage = byId("queue-status");
const detail = byId("ticket-detail");
const update = byId("update-ticket");
const create = byId("create-ticket");
let tickets = readTickets();
let selected = tickets[0].id;

function saveTickets() {
  try {
    localStorage.setItem(key, JSON.stringify(tickets));
    return "";
  } catch {
    return " Changes are available for this session only.";
  }
}

function renderQueue(message = "") {
  const countIds = { Open: "count-open", "In progress": "count-progress", Resolved: "count-resolved" };
  for (const [status, id] of Object.entries(countIds)) {
    byId(id).textContent = tickets.filter(ticket => ticket.status === status).length;
  }

  const query = search.value.trim().toLowerCase();
  const shown = tickets.filter(ticket =>
    `hd-${ticket.id} ${ticket.subject} ${ticket.description}`.toLowerCase().includes(query)
    && (!statusFilter.value || ticket.status === statusFilter.value)
    && (!priorityFilter.value || ticket.priority === priorityFilter.value)
  );
  statusMessage.textContent = `${message}${message ? " " : ""}${shown.length} of ${tickets.length} tickets shown.`;
  if (!shown.length) {
    const empty = document.createElement("li");
    empty.textContent = "No tickets match these filters.";
    ticketList.replaceChildren(empty);
    return;
  }
  ticketList.replaceChildren(...shown.map(ticket => {
    const item = document.createElement("li");
    const header = document.createElement("div");
    const button = document.createElement("button");
    const priority = document.createElement("span");
    const metadata = document.createElement("p");
    header.className = "record-header";
    button.type = "button";
    button.textContent = ticket.subject;
    button.setAttribute("aria-pressed", String(ticket.id === selected));
    button.setAttribute("aria-controls", "ticket-detail");
    button.addEventListener("click", () => {
      selected = ticket.id;
      ticketList.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      renderDetail();
      if (matchMedia("(max-width: 730px)").matches) byId("detail-title").focus();
    });
    priority.className = `badge ${ticket.priority.toLowerCase()}`;
    priority.textContent = ticket.priority;
    metadata.className = "meta";
    metadata.textContent = `HD-${ticket.id} · ${ticket.status} · ${ticket.assignee}`;
    header.append(button, priority);
    item.append(header, metadata);
    return item;
  }));
}

function renderDetail() {
  const ticket = tickets.find(item => item.id === selected);
  detail.hidden = !ticket;
  if (!ticket) return;
  byId("detail-id").textContent = `HD-${ticket.id} · ${ticket.priority} priority`;
  byId("detail-title").textContent = ticket.subject;
  byId("detail-description").textContent = ticket.description;
  update.elements.assignee.value = ticket.assignee;
  update.elements.status.value = ticket.status;
  byId("activity").replaceChildren(...ticket.activity.map(entry => {
    const li = document.createElement("li");
    li.textContent = entry;
    return li;
  }));
}

function resetFilters() {
  search.value = "";
  statusFilter.value = "";
  priorityFilter.value = "";
}

search.addEventListener("input", () => renderQueue());
statusFilter.addEventListener("change", () => renderQueue());
priorityFilter.addEventListener("change", () => renderQueue());

update.addEventListener("submit", event => {
  event.preventDefault();
  const ticket = tickets.find(item => item.id === selected);
  const changes = [];
  const { assignee, status } = update.elements;
  if (ticket.assignee !== assignee.value) changes.push(assignee.value === "Unassigned" ? "Assignment cleared." : `Assigned to ${assignee.value}.`);
  if (ticket.status !== status.value) changes.push(`Status changed from ${ticket.status} to ${status.value}.`);
  if (!changes.length) {
    renderQueue("Ticket is up to date.");
    return;
  }
  ticket.assignee = assignee.value;
  ticket.status = status.value;
  ticket.activity.push(...changes);
  renderQueue(`Ticket HD-${ticket.id} updated.${saveTickets()}`);
  renderDetail();
});

for (const field of [create.elements.subject, create.elements.description]) {
  field.addEventListener("input", () => field.setCustomValidity(""));
}
create.addEventListener("submit", event => {
  event.preventDefault();
  const { subject, description, priority } = create.elements;
  for (const field of [subject, description]) {
    if (!field.value.trim()) {
      field.setCustomValidity("Enter text for this field.");
      field.reportValidity();
      return;
    }
  }
  selected = Math.max(...tickets.map(ticket => ticket.id)) + 1;
  tickets.unshift({
    id: selected, subject: subject.value.trim(), description: description.value.trim(), priority: priority.value,
    status: "Open", assignee: "Unassigned", activity: ["Request received."],
  });
  resetFilters();
  create.reset();
  renderQueue(`Ticket HD-${selected} created.${saveTickets()}`);
  renderDetail();
  byId("detail-title").focus();
});

byId("reset").addEventListener("click", () => {
  tickets = structuredClone(samples);
  selected = tickets[0].id;
  resetFilters();
  create.reset();
  renderQueue(`Sample queue restored.${saveTickets()}`);
  renderDetail();
});

renderQueue();
renderDetail();
