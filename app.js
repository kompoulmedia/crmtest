const STORAGE_KEY = "northstar-crm-state-v1";

function getSeedState() {
  return {
    contacts: [
      {
        id: crypto.randomUUID(),
        name: "Avery Parker",
        company: "Helio Labs",
        email: "avery@heliolabs.com",
        owner: "Nina",
        stage: "Proposal",
        value: 42000,
        nextStepDate: "2026-04-21",
      },
      {
        id: crypto.randomUUID(),
        name: "Marcus Lee",
        company: "Cinder Health",
        email: "marcus@cinderhealth.com",
        owner: "Jon",
        stage: "Qualified",
        value: 28000,
        nextStepDate: "2026-04-20",
      },
      {
        id: crypto.randomUUID(),
        name: "Priya Shah",
        company: "North Dock",
        email: "priya@northdock.com",
        owner: "Nina",
        stage: "Negotiation",
        value: 65000,
        nextStepDate: "2026-04-19",
      },
      {
        id: crypto.randomUUID(),
        name: "Jordan Kim",
        company: "Studio Metric",
        email: "jordan@studiometric.co",
        owner: "Theo",
        stage: "Lead",
        value: 12000,
        nextStepDate: "2026-04-24",
      },
      {
        id: crypto.randomUUID(),
        name: "Elena Torres",
        company: "Harbor Grid",
        email: "elena@harborgrid.io",
        owner: "Theo",
        stage: "Closed Won",
        value: 74000,
        nextStepDate: "2026-04-17",
      },
    ],
    tasks: [
      {
        id: crypto.randomUUID(),
        title: "Send proposal revision to Helio Labs",
        owner: "Nina",
        dueDate: "2026-04-19",
        done: false,
      },
      {
        id: crypto.randomUUID(),
        title: "Prepare procurement notes for Harbor Grid expansion",
        owner: "Theo",
        dueDate: "2026-04-20",
        done: false,
      },
      {
        id: crypto.randomUUID(),
        title: "Book discovery call with Studio Metric",
        owner: "Theo",
        dueDate: "2026-04-22",
        done: true,
      },
    ],
    activity: [
      {
        id: crypto.randomUUID(),
        title: "Elena Torres moved to Closed Won",
        detail: "Harbor Grid signed a 12-month expansion plan worth $74,000.",
        timestamp: "2 hours ago",
      },
      {
        id: crypto.randomUUID(),
        title: "Marcus Lee requested a stakeholder recap",
        detail: "Cinder Health wants a summary before next week's pricing review.",
        timestamp: "4 hours ago",
      },
      {
        id: crypto.randomUUID(),
        title: "Avery Parker opened the proposal",
        detail: "Helio Labs viewed the pricing deck three times this afternoon.",
        timestamp: "Today",
      },
    ],
  };
}

const stageOrder = ["Lead", "Qualified", "Proposal", "Negotiation", "Closed Won"];

let state = loadState();
let activeFilter = "";

const el = {
  qualifiedCount: document.querySelector("#qualified-count"),
  dueTodayCount: document.querySelector("#due-today-count"),
  pipelineTotal: document.querySelector("#pipeline-total"),
  openRevenue: document.querySelector("#open-revenue"),
  winRate: document.querySelector("#win-rate"),
  activeAccounts: document.querySelector("#active-accounts"),
  urgentTasks: document.querySelector("#urgent-tasks"),
  pipelineBoard: document.querySelector("#pipeline-board"),
  accountsTable: document.querySelector("#accounts-table"),
  taskList: document.querySelector("#task-list"),
  activityFeed: document.querySelector("#activity-feed"),
  contactForm: document.querySelector("#contact-form"),
  searchInput: document.querySelector("#search-input"),
  resetButton: document.querySelector("#seed-reset"),
  highValueButton: document.querySelector("#focus-high-value"),
  pipelineColumnTemplate: document.querySelector("#pipeline-column-template"),
  dealCardTemplate: document.querySelector("#deal-card-template"),
};

render();
bindEvents();

function bindEvents() {
  el.contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(el.contactForm);
    const contact = Object.fromEntries(formData.entries());
    const ownerPool = ["Nina", "Jon", "Theo", "Maya"];

    state.contacts.unshift({
      id: crypto.randomUUID(),
      name: contact.name.trim(),
      company: contact.company.trim(),
      email: contact.email.trim(),
      owner: ownerPool[state.contacts.length % ownerPool.length],
      stage: contact.stage,
      value: Number(contact.value || 0),
      nextStepDate: contact.nextStepDate,
    });

    state.activity.unshift({
      id: crypto.randomUUID(),
      title: `${contact.name.trim()} added to ${contact.stage}`,
      detail: `${contact.company.trim()} entered the CRM with a projected value of ${formatCurrency(Number(contact.value || 0))}.`,
      timestamp: "Just now",
    });

    saveState();
    el.contactForm.reset();
    setDefaultDate();
    activeFilter = "";
    el.searchInput.value = "";
    render();
  });

  el.searchInput.addEventListener("input", (event) => {
    activeFilter = event.target.value.trim().toLowerCase();
    renderAccounts();
  });

  el.resetButton.addEventListener("click", () => {
    state = getSeedState();
    saveState();
    activeFilter = "";
    el.searchInput.value = "";
    setDefaultDate();
    render();
  });

  el.highValueButton.addEventListener("click", () => {
    activeFilter = "high-value";
    renderAccounts();
  });

  el.taskList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-task-id]");
    if (!button) return;

    const task = state.tasks.find((item) => item.id === button.dataset.taskId);
    if (!task) return;

    task.done = !task.done;
    state.activity.unshift({
      id: crypto.randomUUID(),
      title: `${task.done ? "Completed" : "Reopened"} task`,
      detail: task.title,
      timestamp: "Just now",
    });

    saveState();
    render();
  });
}

function render() {
  setDefaultDate();
  renderMetrics();
  renderPipeline();
  renderAccounts();
  renderTasks();
  renderActivity();
}

function renderMetrics() {
  const openContacts = state.contacts.filter((contact) => contact.stage !== "Closed Won");
  const closedContacts = state.contacts.filter((contact) => contact.stage === "Closed Won");
  const openRevenue = openContacts.reduce((sum, contact) => sum + contact.value, 0);
  const qualifiedCount = state.contacts.filter((contact) =>
    ["Qualified", "Proposal", "Negotiation"].includes(contact.stage),
  ).length;
  const dueToday = state.tasks.filter((task) => isDueToday(task.dueDate) && !task.done).length;
  const urgentTasks = state.tasks.filter((task) => !task.done && isUrgent(task.dueDate)).length;
  const winRate = state.contacts.length
    ? Math.round((closedContacts.length / state.contacts.length) * 100)
    : 0;

  el.qualifiedCount.textContent = String(qualifiedCount);
  el.dueTodayCount.textContent = String(dueToday);
  el.pipelineTotal.textContent = formatCurrency(openRevenue);
  el.openRevenue.textContent = formatCurrency(openRevenue);
  el.winRate.textContent = `${winRate}%`;
  el.activeAccounts.textContent = String(state.contacts.length);
  el.urgentTasks.textContent = String(urgentTasks);
}

function renderPipeline() {
  el.pipelineBoard.innerHTML = "";

  stageOrder.forEach((stage, index) => {
    const contacts = state.contacts.filter((contact) => contact.stage === stage);
    const total = contacts.reduce((sum, contact) => sum + contact.value, 0);
    const column = el.pipelineColumnTemplate.content.firstElementChild.cloneNode(true);

    column.classList.add("fade-in");
    column.style.animationDelay = `${index * 70}ms`;
    column.querySelector(".stage-name").textContent = stage;
    column.querySelector(".stage-total").textContent = formatCurrency(total);
    column.querySelector(".stage-count").textContent = `${contacts.length} deals`;

    const cardsHost = column.querySelector(".stage-cards");
    contacts.forEach((contact) => {
      const card = el.dealCardTemplate.content.firstElementChild.cloneNode(true);
      card.querySelector(".deal-name").textContent = contact.name;
      card.querySelector(".deal-owner").textContent = contact.owner;
      card.querySelector(".deal-company").textContent = contact.company;
      card.querySelector(".deal-value").textContent = formatCurrency(contact.value);
      card.querySelector(".deal-date").textContent = formatDate(contact.nextStepDate);
      cardsHost.append(card);
    });

    if (!contacts.length) {
      const empty = document.createElement("p");
      empty.className = "deal-company";
      empty.textContent = "No deals in this stage.";
      cardsHost.append(empty);
    }

    el.pipelineBoard.append(column);
  });
}

function renderAccounts() {
  el.accountsTable.innerHTML = "";

  const contacts = state.contacts.filter((contact) => {
    if (activeFilter === "high-value") return contact.value >= 40000;
    if (!activeFilter) return true;

    const haystack =
      `${contact.name} ${contact.company} ${contact.owner} ${contact.stage}`.toLowerCase();
    return haystack.includes(activeFilter);
  });

  contacts.forEach((contact) => {
    const row = document.createElement("tr");
    row.className = "fade-in";
    row.innerHTML = `
      <td>
        <div class="contact-cell">
          <strong>${escapeHtml(contact.name)}</strong>
          <span>${escapeHtml(contact.company)} - ${escapeHtml(contact.email)}</span>
        </div>
      </td>
      <td><span class="badge">${escapeHtml(contact.stage)}</span></td>
      <td><span class="owner-chip">${escapeHtml(contact.owner)}</span></td>
      <td>${formatCurrency(contact.value)}</td>
      <td>${formatDate(contact.nextStepDate)}</td>
    `;
    el.accountsTable.append(row);
  });

  if (!contacts.length) {
    const row = document.createElement("tr");
    row.innerHTML = `<td colspan="5" class="task-meta">No contacts match the current filter.</td>`;
    el.accountsTable.append(row);
  }
}

function renderTasks() {
  el.taskList.innerHTML = "";

  const sortedTasks = [...state.tasks].sort((a, b) => Number(a.done) - Number(b.done));

  sortedTasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = "task-item fade-in";
    item.innerHTML = `
      <div class="task-row">
        <div>
          <strong>${escapeHtml(task.title)}</strong>
          <div class="task-meta">${escapeHtml(task.owner)} - Due ${formatDate(task.dueDate)}</div>
        </div>
        <button data-task-id="${task.id}">
          ${task.done ? "Undo" : "Done"}
        </button>
      </div>
    `;
    el.taskList.append(item);
  });
}

function renderActivity() {
  el.activityFeed.innerHTML = "";

  state.activity.slice(0, 5).forEach((entry) => {
    const item = document.createElement("li");
    item.className = "activity-item fade-in";
    item.innerHTML = `
      <strong>${escapeHtml(entry.title)}</strong>
      <p>${escapeHtml(entry.detail)}</p>
      <span class="task-meta">${escapeHtml(entry.timestamp)}</span>
    `;
    el.activityFeed.append(item);
  });
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return getSeedState();
  }

  try {
    return JSON.parse(saved);
  } catch {
    return getSeedState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function setDefaultDate() {
  const input = el.contactForm.querySelector('input[name="nextStepDate"]');
  if (!input.value) {
    input.value = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

function isDueToday(value) {
  return value === new Date().toISOString().slice(0, 10);
}

function isUrgent(value) {
  const due = new Date(`${value}T12:00:00`).getTime();
  const now = Date.now();
  return due >= now && due - now <= 1000 * 60 * 60 * 48;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
