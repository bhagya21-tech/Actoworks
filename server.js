const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DB_PATH = path.join(ROOT, "data", "db.json");
const PUBLIC_FILES = new Set(["/", "/index.html", "/styles.css", "/app.js", "/README.md"]);

function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(data));
}

function sendFile(res, requestPath) {
  const filePath = requestPath === "/" ? path.join(ROOT, "index.html") : path.join(ROOT, requestPath);
  const resolved = path.resolve(filePath);

  if (!resolved.startsWith(ROOT) || !PUBLIC_FILES.has(requestPath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const contentType = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".md": "text/markdown",
  }[path.extname(resolved)] || "text/plain";

  res.writeHead(200, { "Content-Type": contentType });
  fs.createReadStream(resolved).pipe(res);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function generateEventGraph(event) {
  return [
    ["Speakers", 38, `${event.eventName || "This event"} has strong founder and investor programming.`],
    ["Investors", 24, "Seed and Series A investors match the fundraising goal."],
    ["Sponsors", 16, "Enterprise platforms and startup ecosystem partners are relevant."],
    ["Sessions", 42, "AI, SaaS, growth, fundraising, and enterprise buyer sessions found."],
    ["Workshops", 9, "Pitch, sales, and customer discovery workshops are available."],
    ["Likely Attendees", 1800, `${event.location || "The venue"} audience includes founders, buyers, and operators.`],
  ];
}

function normalizeList(values) {
  return Array.isArray(values) ? values.map((value) => String(value).toLowerCase()) : [];
}

function hasAny(values, keywords) {
  return keywords.some((keyword) => values.some((value) => value.includes(keyword)));
}

function cleanIndustry(workspace) {
  return (
    workspace?.startup?.industry ||
    workspace?.profile?.industry ||
    workspace?.startup?.description ||
    "your market"
  );
}

function opportunityTemplates(workspace) {
  const goals = normalizeList(workspace.goals);
  const lookingFor = normalizeList(workspace.lookingFor);
  const challenges = normalizeList(workspace.challenges);
  const industry = cleanIndustry(workspace);
  const stage = workspace?.startup?.stage || "current";
  const startup = workspace?.startup?.startup || "your startup";
  const eventName = workspace?.event?.eventName || "this event";

  const templates = [];

  if (hasAny([...goals, ...lookingFor, ...challenges], ["fund", "investor", "raise"])) {
    templates.push(
      {
        name: "Rhea Malhotra",
        company: "Northstar Seed Fund",
        role: "Seed Investor",
        type: "Investor",
        priority: "High",
        score: 94,
        signal: `${stage} stage + ${industry} investment thesis`,
        reason: `Matches your funding goal because Northstar backs ${stage.toLowerCase()} teams in ${industry}.`,
        action: `Ask for feedback on ${startup}'s round narrative and request one investor intro.`,
      },
      {
        name: "Arjun Menon",
        company: "Operator Angels",
        role: "Angel Investor",
        type: "Investor",
        priority: "Medium",
        score: 86,
        signal: "Angel network + founder-led sales experience",
        reason: `Relevant because you selected fundraising and need investors who understand early ${industry} execution.`,
        action: "Share your traction, ask what proof is missing, and capture next-step objections.",
      }
    );
  }

  if (hasAny([...goals, ...lookingFor, ...challenges], ["customer", "sales", "growth"])) {
    templates.push(
      {
        name: "Meera Iyer",
        company: "ScaleOps Global",
        role: "VP Business Operations",
        type: "Customer",
        priority: "High",
        score: 92,
        signal: `Buyer role + stated interest in ${industry}`,
        reason: `Strong customer target because their team likely feels the pain described in your startup context.`,
        action: "Ask about their current workflow, quantify the cost of the problem, and propose a pilot.",
      },
      {
        name: "Kabir Shah",
        company: "EnterpriseWorks",
        role: "Head of Partnerships",
        type: "Customer",
        priority: "Medium",
        score: 82,
        signal: "Enterprise buying influence + event attendance",
        reason: `Useful validation contact at ${eventName} for understanding buying urgency in ${industry}.`,
        action: "Validate budget owner, decision timeline, and integration requirements.",
      }
    );
  }

  if (hasAny([...goals, ...lookingFor], ["partner", "partnership"])) {
    templates.push({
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

  if (hasAny([...goals, ...lookingFor, ...challenges], ["hire", "talent", "engineer", "designer", "recruit"])) {
    templates.push(
      {
        name: "Nikhil Verma",
        company: "TalentGrid",
        role: "Startup Talent Partner",
        type: "Recruit",
        priority: "High",
        score: 89,
        signal: "Hiring challenge + startup talent network",
        reason: `Relevant because your profile indicates hiring needs for a ${stage.toLowerCase()} company.`,
        action: "Ask for 3 candidate profiles and clarify your most urgent role requirements.",
      },
      {
        name: "Priya Nair",
        company: "BuildFast Studio",
        role: "Product Design Lead",
        type: "Recruit",
        priority: "Medium",
        score: 80,
        signal: "Design leadership + startup advisory history",
        reason: "Useful if your team needs product, UX, or prototype support before scaling.",
        action: "Discuss design gaps, roadmap risk, and short advisory availability.",
      }
    );
  }

  if (hasAny([...goals, ...lookingFor], ["mentor", "learn", "trend"])) {
    templates.push({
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

  if (!templates.length) {
    templates.push({
      name: "Aisha Kapoor",
      company: "Event Strategy Desk",
      role: "Startup Ecosystem Lead",
      type: "Partner",
      priority: "Medium",
      score: 76,
      signal: "General ecosystem relevance",
      reason: `A broad discovery contact because your current goals are not specific enough for narrow matching.`,
      action: "Clarify your top event objective and ask who else you should meet.",
    });
  }

  return templates;
}

function generateOpportunities(workspace = {}) {
  return opportunityTemplates(workspace)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}

function createFollowup(note) {
  const firstName = String(note.person || "there").split(" ")[0];
  return {
    id: crypto.randomUUID(),
    title: `Follow up with ${note.person || "new contact"}`,
    due: note.followDate || new Date().toISOString().slice(0, 10),
    tag: note.tag || "Contact",
    detail: `${note.tag || "Contact"} conversation summarized by AI. ${note.notes || ""}`,
    emailDraft: `Subject: Follow-up from the event\n\nHi ${firstName},\n\nIt was great speaking with you. I captured the key point from our conversation:\n\n${note.notes || "We discussed a possible collaboration."}\n\nA useful next step would be to share more context and schedule a short call.\n\nBest,\nAarav`,
  };
}

async function handleApi(req, res, pathname) {
  const db = readDb();

  if (req.method === "GET" && pathname === "/api/health") {
    sendJson(res, 200, { ok: true, product: "ActoWorks" });
    return;
  }

  if (req.method === "POST" && pathname === "/api/auth/demo") {
    const body = await readBody(req);
    const user = { id: crypto.randomUUID(), email: body.email || "founder@flowpilot.ai" };
    db.users.push(user);
    writeDb(db);
    sendJson(res, 200, { user });
    return;
  }

  if (req.method === "GET" && pathname === "/api/workspace") {
    sendJson(res, 200, db.workspaces.demo || {});
    return;
  }

  if (req.method === "PUT" && pathname === "/api/workspace") {
    db.workspaces.demo = await readBody(req);
    writeDb(db);
    sendJson(res, 200, { saved: true });
    return;
  }

  if (req.method === "POST" && pathname === "/api/events/research") {
    const event = await readBody(req);
    const graph = generateEventGraph(event);
    db.events.push({ id: crypto.randomUUID(), ...event, graph });
    writeDb(db);
    sendJson(res, 200, { graph });
    return;
  }

  if (req.method === "POST" && pathname === "/api/opportunities/generate") {
    const workspace = await readBody(req);
    const opportunities = generateOpportunities(workspace);
    db.opportunities = opportunities;
    writeDb(db);
    sendJson(res, 200, { opportunities });
    return;
  }

  if (req.method === "POST" && pathname === "/api/followups") {
    const followup = createFollowup(await readBody(req));
    db.followups.unshift(followup);
    writeDb(db);
    sendJson(res, 200, { followup });
    return;
  }

  sendJson(res, 404, { error: "API route not found" });
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "OPTIONS") {
    sendJson(res, 200, { ok: true });
    return;
  }

  try {
    if (pathname.startsWith("/api/")) {
      await handleApi(req, res, pathname);
      return;
    }
    sendFile(res, pathname);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`ActoWorks running at http://localhost:${PORT}`);
});
