const STORAGE_KEY = "actoworks_workspace_v1";
const USER_KEY = "actoworks_user_v1";
const API_ENABLED = location.protocol.startsWith("http");

const defaultState = {
  profileSaved: false,
  activeFilter: "all",
  workspace: null,
  graph: [
    ["Speakers", 38, "Founders, operators, and policy leaders"],
    ["Investors", 24, "VC partners, angels, and corporate venture teams"],
    ["Sponsors", 16, "Cloud, fintech, legal, and ecosystem partners"],
    ["Sessions", 42, "AI, SaaS, growth, and fundraising tracks"],
    ["Workshops", 9, "Pitch clinics and enterprise sales sessions"],
    ["Likely Attendees", 1800, "Startup founders, buyers, and talent"],
  ],
  opportunities: [
    {
      name: "Sarah Johnson",
      company: "XYZ Ventures",
      role: "Partner",
      type: "Investor",
      priority: "High",
      score: 96,
      signal: "Portfolio fit + recent AI workflow investments",
      reason: "Invests in seed-stage AI workflow companies and recently backed two sales automation startups.",
      action: "Open with traction, then ask for feedback on the seed round narrative.",
    },
    {
      name: "Vikram Rao",
      company: "Orbit Retail Group",
      role: "Head of Revenue Operations",
      type: "Customer",
      priority: "High",
      score: 92,
      signal: "Buyer persona + active CRM automation research",
      reason: "Runs a 400-person sales organization and is attending sessions on CRM automation.",
      action: "Offer a 15-minute pilot discussion focused on note-to-CRM workflows.",
    },
    {
      name: "Maya Chen",
      company: "LaunchBridge",
      role: "Managing Director",
      type: "Partner",
      priority: "Medium",
      score: 84,
      signal: "Accelerator channel + portfolio need",
      reason: "Works with accelerators that need operational tooling for portfolio companies.",
      action: "Discuss a partner channel for portfolio sales productivity.",
    },
    {
      name: "Daniel Foster",
      company: "Northstar Angels",
      role: "Angel Investor",
      type: "Investor",
      priority: "Medium",
      score: 81,
      signal: "Angel check size + B2B SaaS history",
      reason: "Angel checks into B2B SaaS teams with early revenue and founder-led sales motion.",
      action: "Ask for intros to operators who can validate buying urgency.",
    },
    {
      name: "Nisha Kapoor",
      company: "CloudScale",
      role: "Startup Partnerships",
      type: "Partner",
      priority: "Low",
      score: 68,
      signal: "Startup credits + co-selling support",
      reason: "Can unlock credits and co-selling support for AI startups serving sales teams.",
      action: "Explore startup program benefits and marketplace requirements.",
    },
    {
      name: "Omar Williams",
      company: "TalentGrid",
      role: "VP People",
      type: "Customer",
      priority: "Medium",
      score: 78,
      signal: "Distributed team + relationship-heavy workflow",
      reason: "Leads hiring for a company with distributed sales teams and heavy interview note workflows.",
      action: "Position ActoWorks as relationship intelligence for recruiting conversations.",
    },
  ],
  tasks: [
    {
      title: "Send Sarah Johnson seed deck and usage metrics",
      due: "Aug 24, 2026",
      detail: "Include pilot retention, CRM update accuracy, and target raise size.",
    },
    {
      title: "Book demo with Vikram Rao",
      due: "Aug 25, 2026",
      detail: "Focus demo on sales call notes, CRM sync, and manager visibility.",
    },
    {
      title: "Share partner one-pager with Maya Chen",
      due: "Aug 27, 2026",
      detail: "Frame the offer around accelerator portfolio outcomes.",
    },
  ],
};

const savedState = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
const state = savedState ? { ...defaultState, ...savedState } : structuredClone(defaultState);

const views = document.querySelectorAll(".view");
const navItems = document.querySelectorAll(".nav-item");
const chips = document.querySelectorAll(".chip");
const memoryScore = document.querySelector("#memoryScore");
const memoryProgress = document.querySelector("#memoryProgress");
const knowledgeGraph = document.querySelector("#knowledgeGraph");
const opportunityCards = document.querySelector("#opportunityCards");
const highPriority = document.querySelector("#highPriority");
const taskList = document.querySelector("#taskList");
const noteForm = document.querySelector("#noteForm");
const notePerson = noteForm.querySelector('[name="person"]');
const noteNotes = noteForm.querySelector('[name="notes"]');
const noteTag = noteForm.querySelector('[name="tag"]');
const consoleStatus = document.querySelector("#consoleStatus");
const authScreen = document.querySelector("#authScreen");
const authForm = document.querySelector("#authForm");
const googleDemo = document.querySelector("#googleDemo");
const signedInUser = document.querySelector("#signedInUser");
const signOut = document.querySelector("#signOut");
const aiLoader = document.querySelector("#aiLoader");
const loaderTitle = document.querySelector("#loaderTitle");
const loaderText = document.querySelector("#loaderText");
const taskCount = document.querySelector("#taskCount");

function persist() {
  state.workspace = collectWorkspace();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (API_ENABLED) {
    fetch("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    }).catch(() => {});
  }
}

function collectWorkspace() {
  return {
    profile: getFormValues("#profileForm"),
    startup: getFormValues("#startupForm"),
    event: getFormValues("#eventForm"),
    goals: selectedChips("goals"),
    challenges: selectedChips("challenges"),
    lookingFor: selectedChips("lookingFor"),
  };
}

function fillForm(formId, values = {}) {
  Object.entries(values).forEach(([name, value]) => {
    const field = document.querySelector(`${formId} [name="${name}"]`);
    if (field) {
      field.value = value;
    }
  });
}

function restoreWorkspace() {
  if (!state.workspace) {
    return;
  }
  fillForm("#profileForm", state.workspace.profile);
  fillForm("#startupForm", state.workspace.startup);
  fillForm("#eventForm", state.workspace.event);

  ["goals", "challenges", "lookingFor"].forEach((group) => {
    const selected = new Set(state.workspace[group] || []);
    document.querySelectorAll(`[data-group="${group}"] .chip`).forEach((chip) => {
      chip.classList.toggle("selected", selected.has(chip.textContent.trim()));
    });
  });
}

function showLoader(title, text, callback) {
  loaderTitle.textContent = title;
  loaderText.textContent = text;
  aiLoader.classList.add("active");
  window.setTimeout(async () => {
    await callback();
    aiLoader.classList.remove("active");
    persist();
  }, 850);
}

function setUser(email) {
  localStorage.setItem(USER_KEY, JSON.stringify({ email }));
  if (API_ENABLED) {
    fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => {});
  }
  signedInUser.textContent = email;
  authScreen.classList.add("hidden");
}

function restoreUser() {
  const user = JSON.parse(localStorage.getItem(USER_KEY) || "null");
  if (user?.email) {
    signedInUser.textContent = user.email;
    authScreen.classList.add("hidden");
  }
}

function setView(viewId) {
  views.forEach((view) => view.classList.toggle("active", view.id === viewId));
  navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === viewId));
}

function selectedChips(group) {
  return [...document.querySelectorAll(`[data-group="${group}"] .chip.selected`)].map((chip) =>
    chip.textContent.trim()
  );
}

function updateMemoryScore() {
  const selectedCount = document.querySelectorAll(".chip.selected").length;
  const score = Math.min(100, 42 + selectedCount * 5 + (state.profileSaved ? 18 : 0));
  memoryScore.textContent = `${score}%`;
  memoryProgress.style.width = `${score}%`;
  persist();
}

function renderGraph() {
  knowledgeGraph.innerHTML = state.graph
    .map(
      ([label, value, description]) => `
        <div class="graph-node">
          <strong>${value.toLocaleString()}</strong>
          <span>${label}</span>
          <p>${description}</p>
        </div>
      `
    )
    .join("");
}

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function priorityClass(priority) {
  return `priority-${priority.toLowerCase()}`;
}

function normalizeList(values) {
  return Array.isArray(values) ? values.map((value) => String(value).toLowerCase()) : [];
}

function hasAny(values, keywords) {
  return keywords.some((keyword) => values.some((value) => value.includes(keyword)));
}

function generateLocalOpportunities(workspace) {
  const goals = normalizeList(workspace.goals);
  const lookingFor = normalizeList(workspace.lookingFor);
  const challenges = normalizeList(workspace.challenges);
  const allSignals = [...goals, ...lookingFor, ...challenges];
  const industry = workspace.startup.industry || workspace.profile.industry || workspace.startup.description || "your market";
  const stage = workspace.startup.stage || "current";
  const startup = workspace.startup.startup || "your startup";
  const cards = [];

  if (hasAny(allSignals, ["fund", "investor", "raise"])) {
    cards.push({
      name: "Rhea Malhotra",
      company: "Northstar Seed Fund",
      role: "Seed Investor",
      type: "Investor",
      priority: "High",
      score: 94,
      signal: `${stage} stage + ${industry} investment thesis`,
      reason: `Matches your funding goal because this investor backs ${stage.toLowerCase()} teams in ${industry}.`,
      action: `Ask for feedback on ${startup}'s round narrative and request one investor intro.`,
    });
  }

  if (hasAny(allSignals, ["customer", "sales", "growth"])) {
    cards.push({
      name: "Meera Iyer",
      company: "ScaleOps Global",
      role: "VP Business Operations",
      type: "Customer",
      priority: "High",
      score: 92,
      signal: `Buyer role + stated interest in ${industry}`,
      reason: "Strong customer target because their team likely feels the pain described in your startup context.",
      action: "Ask about their current workflow, quantify the cost of the problem, and propose a pilot.",
    });
  }

  if (hasAny(allSignals, ["partner", "partnership"])) {
    cards.push({
      name: "Ananya Bose",
      company: "LaunchBridge Accelerator",
      role: "Ecosystem Partnerships Lead",
      type: "Partner",
      priority: "High",
      score: 90,
      signal: "Portfolio channel + founder community access",
      reason: `Can introduce ${startup} to portfolio companies and startup communities relevant to ${industry}.`,
      action: "Pitch a partner pilot with a clear benefit for their portfolio startups.",
    });
  }

  if (hasAny(allSignals, ["hire", "talent", "engineer", "designer", "recruit"])) {
    cards.push({
      name: "Nikhil Verma",
      company: "TalentGrid",
      role: "Startup Talent Partner",
      type: "Recruit",
      priority: "High",
      score: 89,
      signal: "Hiring challenge + startup talent network",
      reason: `Relevant because your profile indicates hiring needs for a ${stage.toLowerCase()} company.`,
      action: "Ask for 3 candidate profiles and clarify your most urgent role requirements.",
    });
  }

  if (hasAny(allSignals, ["mentor", "learn", "trend"])) {
    cards.push({
      name: "Devika Raman",
      company: "SaaS Operators Guild",
      role: "Founder Mentor",
      type: "Mentor",
      priority: "Medium",
      score: 83,
      signal: "Operator experience + learning goal",
      reason: `Good mentor match for market strategy, positioning, and founder decisions in ${industry}.`,
      action: "Ask for one specific critique on positioning and one operator introduction.",
    });
  }

  return cards.length
    ? cards.sort((a, b) => b.score - a.score)
    : [
        {
          name: "Aisha Kapoor",
          company: "Event Strategy Desk",
          role: "Startup Ecosystem Lead",
          type: "Partner",
          priority: "Medium",
          score: 76,
          signal: "General ecosystem relevance",
          reason: "A broad discovery contact because your current goals are not specific enough for narrow matching.",
          action: "Clarify your top event objective and ask who else you should meet.",
        },
      ];
}

function renderOpportunities() {
  const cards =
    state.activeFilter === "all"
      ? state.opportunities
      : state.opportunities.filter((item) => item.type === state.activeFilter);

  opportunityCards.innerHTML = cards
    .map(
      (item) => `
        <article class="panel opportunity-card">
          <div class="card-top">
            <div class="person-avatar">${initials(item.name)}</div>
            <span class="badge ${priorityClass(item.priority)}">${item.priority}</span>
          </div>
          <div>
            <h3>${item.name}</h3>
            <div class="card-meta">${item.role} at ${item.company}</div>
          </div>
          <div class="score-strip">
            <span class="badge">${item.type}</span>
            <strong>${item.score}% match</strong>
          </div>
          <div class="card-reason">${item.reason}</div>
          <div class="proof-signal">Signal: ${item.signal}</div>
          <p>${item.action}</p>
          <div class="card-actions">
            <button class="primary-btn" type="button" data-card-action="plan" data-name="${item.name}" data-company="${item.company}" data-role="${item.role}" data-type="${item.type}">Plan Intro</button>
            <button class="ghost-btn" type="button" data-card-action="note" data-name="${item.name}" data-company="${item.company}" data-role="${item.role}" data-type="${item.type}">Add Note</button>
          </div>
        </article>
      `
    )
    .join("");

  highPriority.textContent = state.opportunities.filter((item) => item.priority === "High").length;
}

opportunityCards.addEventListener("click", (event) => {
  const button = event.target.closest("[data-card-action]");
  if (!button) {
    return;
  }

  const { name, company, role, type } = button.dataset;

  if (button.dataset.cardAction === "plan") {
    state.tasks.unshift({
      title: `Plan intro with ${name}`,
      due: "Today",
      detail: `${name} (${role} at ${company}) is a ${type.toLowerCase()} opportunity pulled from your current event plan.`,
      emailDraft: `Subject: Intro with ${name}\n\nHi ${name.split(" ")[0]},\n\nI'd like to plan a short intro based on our event strategy.\n\nBest,\nAarav`,
    });
    renderTasks();
    persist();
    if (consoleStatus) {
      consoleStatus.textContent = "Intro Planned";
    }
    setView("followups");
    return;
  }

  notePerson.value = name;
  noteTag.value = type;
  noteNotes.value = `Follow up with ${name} from ${company}. Role: ${role}. Opportunity type: ${type}.`;
  persist();
  setView("followups");
});

function renderTasks() {
  taskList.innerHTML = state.tasks
    .map((task, index) => {
      const draft =
        task.emailDraft ||
        `Subject: Following up from Startup Mahakumbh\n\nHi,\n\nGreat speaking with you. I wanted to follow up on our conversation.\n\n${task.detail}\n\nBest,\nAarav`;
      const draftUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(draft)}`;
      return `
        <div class="task">
          <strong>${task.title}</strong>
          <span>Due ${task.due}</span>
          <p>${task.detail}</p>
          <div class="task-actions">
            <a class="ghost-btn compact task-link" download="actoworks-followup-${index + 1}.txt" href="${draftUrl}">Export Email Draft</a>
            <button class="ghost-btn compact" type="button" data-complete-task="${index}">Mark Done</button>
          </div>
        </div>
      `;
    })
    .join("");

  taskCount.textContent = `${state.tasks.length} open`;
  document.querySelectorAll("[data-complete-task]").forEach((button) => {
    button.addEventListener("click", () => {
      state.tasks.splice(Number(button.dataset.completeTask), 1);
      persist();
      renderTasks();
    });
  });
}

function getFormValues(formId) {
  const form = document.querySelector(formId);
  return Object.fromEntries(new FormData(form).entries());
}

navItems.forEach((item) => {
  item.addEventListener("click", () => setView(item.dataset.view));
});

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const auth = Object.fromEntries(new FormData(authForm).entries());
  setUser(auth.email);
});

googleDemo.addEventListener("click", () => {
  setUser("google-founder@actoworks.demo");
});

signOut.addEventListener("click", () => {
  localStorage.removeItem(USER_KEY);
  authScreen.classList.remove("hidden");
});

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chip.classList.toggle("selected");
    updateMemoryScore();
  });
});

document.querySelectorAll("input, select, textarea").forEach((field) => {
  field.addEventListener("change", persist);
});

document.querySelector("#saveMemory").addEventListener("click", () => {
  state.profileSaved = true;
  updateMemoryScore();
  persist();
});

document.querySelector("#generatePlan").addEventListener("click", () => {
  showLoader("Generating opportunity plan", "Ranking people by goals, event context, urgency, and relationship value.", async () => {
    state.profileSaved = true;
    const workspace = collectWorkspace();
    if (API_ENABLED) {
      const response = await fetch("/api/opportunities/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workspace),
      });
      const data = await response.json();
      if (data.opportunities?.length) {
        state.opportunities = data.opportunities;
      }
    } else {
      state.opportunities = generateLocalOpportunities(workspace);
    }
    updateMemoryScore();
    renderOpportunities();
    if (consoleStatus) {
      consoleStatus.textContent = "Plan Ready";
    }
    setView("dashboard");
  });
});

document.querySelectorAll("[data-jump]").forEach((button) => {
  button.addEventListener("click", () => {
    setView(button.dataset.jump);
  });
});

document.querySelector("#pitchMode").addEventListener("click", () => {
  state.profileSaved = true;
  state.activeFilter = "all";
  document.querySelectorAll(".segmented button").forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === "all");
  });
  if (consoleStatus) {
    consoleStatus.textContent = "Prize Demo";
  }
  updateMemoryScore();
  renderOpportunities();
  setView("overview");
});

document.querySelector("#researchEvent").addEventListener("click", () => {
  showLoader("Researching event intelligence", "Reading event context, extracting agenda signals, and building the knowledge graph.", async () => {
    const event = getFormValues("#eventForm");
    if (API_ENABLED) {
      const response = await fetch("/api/events/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
      });
      const data = await response.json();
      state.graph = data.graph;
    } else {
      state.graph = [
        ["Speakers", 38, `${event.eventName} has strong founder and investor programming.`],
        ["Investors", 24, "Seed and Series A investors match your fundraising goal."],
        ["Sponsors", 16, "Enterprise platforms and startup ecosystem partners are relevant."],
        ["Sessions", 42, "AI, SaaS, growth, fundraising, and enterprise buyer sessions found."],
        ["Workshops", 9, "Pitch, sales, and customer discovery workshops are available."],
        ["Likely Attendees", 1800, `${event.location} event audience includes founders, buyers, and operators.`],
      ];
    }
    renderGraph();
  });
});

document.querySelectorAll(".segmented button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".segmented button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.activeFilter = button.dataset.filter;
    renderOpportunities();
    persist();
  });
});

document.querySelector("#createFollowup").addEventListener("click", () => {
  showLoader("Creating follow-up package", "Summarizing the conversation and drafting the next action.", async () => {
    const note = getFormValues("#noteForm");
    const voiceFile = document.querySelector('[name="voice"]').files[0];
    const dueDate = new Date(`${note.followDate}T00:00:00`);
    const due = dueDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const voiceText = voiceFile ? ` Voice note attached: ${voiceFile.name}.` : "";
    const emailDraft = `Subject: Follow-up from Startup Mahakumbh\n\nHi ${note.person.split(" ")[0]},\n\nIt was great speaking with you. I noted that you were interested in ${note.notes.toLowerCase()}\n\nA useful next step would be to share our metrics, pilot results, and a short demo.\n\nWould you be open to a 20-minute call next week?\n\nBest,\nAarav`;

    if (API_ENABLED) {
      const response = await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(note),
      });
      const data = await response.json();
      state.tasks.unshift({
        title: data.followup.title,
        due,
        detail: `${data.followup.detail}${voiceText}`,
        emailDraft: data.followup.emailDraft,
      });
    } else {
      state.tasks.unshift({
        title: `Follow up with ${note.person}`,
        due,
        detail: `${note.tag} conversation summarized by AI. ${note.notes}${voiceText}`,
        emailDraft,
      });
    }
    renderTasks();
  });
});

document.querySelector("#resetDemo").addEventListener("click", () => {
  Object.assign(state, structuredClone(defaultState));
  document.querySelectorAll(".chip").forEach((chip, index) => {
    chip.classList.toggle("selected", [0, 1, 3, 5, 7, 10, 11, 14].includes(index));
  });
  document.querySelectorAll(".segmented button").forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === "all");
  });
  updateMemoryScore();
  renderGraph();
  renderOpportunities();
  renderTasks();
  if (consoleStatus) {
    consoleStatus.textContent = "Planning";
  }
  setView("overview");
  persist();
});

restoreUser();
restoreWorkspace();
renderGraph();
renderOpportunities();
renderTasks();
updateMemoryScore();

window.ActoWorksDemo = {
  getProfile: () => ({
    ...getFormValues("#profileForm"),
    ...getFormValues("#startupForm"),
    goals: selectedChips("goals"),
    challenges: selectedChips("challenges"),
    lookingFor: selectedChips("lookingFor"),
  }),
  getEvent: () => getFormValues("#eventForm"),
  state,
};
