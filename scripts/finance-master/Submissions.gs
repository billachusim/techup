/**
 * Tech Faculty: one SUB for every piece of talent work (Bill, 5 Dec 2026).
 * Lives in the Finance Master Apps Script project as its own file (Submissions.gs), next to
 * Payouts.gs. Same identity-token login as the other syncs: no secret is stored here.
 *
 * The website issues every SUB number (website Tasks page, and TF Work desks through the
 * log_submission tool), from SUB-00400. Every 5 minutes this script:
 *  1. sends the desks' decision cells of website SUB rows that changed (HR check L, GM
 *     decision N, Status S, Pay review X, Client AE), so the talent's task moves;
 *  2. sends Evidence items of hand-numbered SUBs once, so the website's duplicate check
 *     also knows work logged before 5 Dec;
 *  3. appends new SUBs to Submissions (A-I, AE-AG) and their items to Evidence items, and
 *     updates rows for resubmissions and AI results. Auto columns (J, K, R, S, T, AB) are
 *     never written.
 * The full fraud chain (duplicates, owner/date, good standing, Fraud log, max 3 send-backs,
 * Thursday review, 14-day re-check) runs on these rows exactly as on hand-logged ones.
 *
 * Setup once: run setupSubmissionsSync() (adds the Client / Source / Website check headers,
 * shows "issued by website" in V1, and starts the 5-minute trigger).
 */
const SUB_BASE = "https://techfaculty.ng";
const SUB_TAB = "Submissions";
const EVIDENCE_TAB = "Evidence items";
const SUB_SYNC_TAB = "_submissions_sync"; // hidden: last decision cells sent per SUB
const FIRST_WEBSITE_SUB = 400;
const COL = { sub: 1, received: 2, talent: 3, contact: 4, slack: 5, task: 6, claim: 7, level: 8, evidence: 9, hr: 12, hrNote: 13, gm: 14, gmNote: 15, amount: 16, status: 19, payReview: 24, client: 31, source: 32, check: 33 };

function submissionsTick() {
  const token = ScriptApp.getIdentityToken();
  if (!token) throw new Error("No identity token: check the appsscript.json scopes (openid, email).");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const sheet = subSheet_();
    const last = lastRowA_(sheet);
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, COL.check).getValues() : [];
    const props = PropertiesService.getScriptProperties();
    const pending = JSON.parse(props.getProperty("subPendingAck") || "{}");
    const res = subPost_(token, "/api/talent-submissions-sync", {
      sheetHighestSub: highestHandSub_(rows),
      decisions: changedDecisions_(rows),
      evidence: newHandEvidence_(props),
      ack: pending.rows || [],
      ackItems: pending.items || [],
    });
    markDecisionsSent_();
    // Saved even if writing stops half-way, so nothing written is appended twice.
    const acked = { rows: [], items: [] };
    try {
      writeSubmissions_(sheet, rows, res.submissions || [], acked);
    } finally {
      props.setProperty("subPendingAck", JSON.stringify(acked));
    }
  } finally {
    lock.releaseLock();
  }
}

function subPost_(token, path, body) {
  const res = UrlFetchApp.fetch(SUB_BASE + path, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: "Bearer " + token },
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  const text = res.getContentText();
  if (res.getResponseCode() >= 300) throw new Error(path + " failed (" + res.getResponseCode() + "): " + text);
  return JSON.parse(text);
}

function subSheet_() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SUB_TAB);
  if (!sheet) throw new Error("No Submissions tab");
  return sheet;
}

/**
 * Last row with something in column A. getLastRow() can't be used: the auto columns are
 * ARRAYFORMULAs that fill every row to the bottom of the tab, so new rows would land
 * there, far below the rows the desks work on (5 Dec: SUB-00400 went to row 2003).
 */
function lastRowA_(sheet) {
  const n = sheet.getMaxRows();
  const vals = sheet.getRange(1, 1, n, 1).getValues();
  for (let i = n - 1; i >= 0; i--) if (String(vals[i][0]).trim() !== "") return i + 1;
  return 1;
}

/** Next free row (by column A), adding rows at the bottom only when the tab is full. */
function nextRow_(sheet, count) {
  const row = lastRowA_(sheet) + 1;
  const need = row + count - 1 - sheet.getMaxRows();
  if (need > 0) sheet.insertRowsAfter(sheet.getMaxRows(), need);
  return row;
}

function subNo_(v) {
  const m = String(v || "").trim().match(/^SUB-(\d{1,7})$/i);
  return m ? Number(m[1]) : 0;
}

/** Highest hand-typed SUB (rows without a Source): the website counter moves past it. */
function highestHandSub_(rows) {
  return rows.reduce((max, r) => (String(r[COL.source - 1]).trim() ? max : Math.max(max, subNo_(r[COL.sub - 1]))), 0);
}

function syncTab_() {
  const ss = SpreadsheetApp.getActive();
  let t = ss.getSheetByName(SUB_SYNC_TAB);
  if (!t) {
    t = ss.insertSheet(SUB_SYNC_TAB);
    t.getRange(1, 1, 1, 2).setValues([["SUB", "Last decision cells sent"]]);
    t.hideSheet();
  }
  return t;
}

let pendingSent_ = [];
/** Decision cells of website SUB rows that changed since the last send. */
function changedDecisions_(rows) {
  const t = syncTab_();
  const sent = {};
  if (t.getLastRow() > 1) t.getRange(2, 1, t.getLastRow() - 1, 2).getValues().forEach((r, i) => (sent[r[0]] = { value: r[1], row: i + 2 }));
  const out = [];
  pendingSent_ = [];
  rows.forEach((r) => {
    const sub = String(r[COL.sub - 1]).trim().toUpperCase();
    if (subNo_(sub) < FIRST_WEBSITE_SUB || !String(r[COL.source - 1]).trim()) return;
    const d = { sub: sub, hr: String(r[COL.hr - 1]), gm: String(r[COL.gm - 1]), status: String(r[COL.status - 1]), payReview: String(r[COL.payReview - 1]), client: String(r[COL.client - 1]) };
    const value = JSON.stringify([d.hr, d.gm, d.status, d.payReview, d.client]);
    if (sent[sub] && sent[sub].value === value) return;
    out.push(d);
    pendingSent_.push({ sub: sub, value: value, row: sent[sub] ? sent[sub].row : 0 });
  });
  return out.slice(0, 2000);
}

function markDecisionsSent_() {
  const t = syncTab_();
  pendingSent_.forEach((p) => {
    if (p.row) t.getRange(p.row, 2).setValue(p.value);
    else t.appendRow([p.sub, p.value]);
  });
  pendingSent_ = [];
}

/** Evidence items of hand-numbered SUBs not sent yet (rows are only ever appended). */
function newHandEvidence_(props) {
  const ev = SpreadsheetApp.getActive().getSheetByName(EVIDENCE_TAB);
  if (!ev) return [];
  const end = lastRowA_(ev);
  // The first runs counted to the bottom of the tab: every real row up to now was sent.
  const sentTo = Math.min(Number(props.getProperty("subEvidenceSentRows") || "1"), end);
  const from = sentTo + 1;
  const last = Math.min(end, from + 2999);
  if (from > last) return [];
  const vals = ev.getRange(from, 1, last - from + 1, 5).getValues();
  props.setProperty("subEvidenceSentRows", String(last));
  return vals
    .filter((r) => subNo_(r[0]) && subNo_(r[0]) < FIRST_WEBSITE_SUB && String(r[4]).trim())
    .map((r) => ({ sub: String(r[0]).trim().toUpperCase(), key: String(r[4]).trim() }));
}

function wat_(iso) {
  return Utilities.formatDate(new Date(iso), "Africa/Lagos", "yyyy-MM-dd HH:mm");
}

function checkText_(s) {
  const parts = [];
  if ((s.dupOtherTalent || []).length) parts.push("DUPLICATE of other talent: " + s.dupOtherTalent.join(", "));
  if ((s.dupSameTalent || []).length) parts.push("Repeat of own work: " + s.dupSameTalent.join(", "));
  if (s.aiStatus === "skipped") parts.push("For the desk (no AI: not a text free entry)");
  else if (s.aiNote) parts.push(s.aiNote);
  if (s.spotCheck) parts.push("SPOT-CHECK: HR re-open this AI pass");
  if (s.version > 1) parts.push("Version " + s.version + " (resubmitted after a fix)");
  if (s.note) parts.push("Talent note: " + s.note);
  return parts.join(" | ").slice(0, 2000);
}

/** Appends new SUBs, updates changed ones, and collects the acks for the next run. */
function writeSubmissions_(sheet, rows, subs, acked) {
  if (!subs.length) return;
  const rowOf = {};
  rows.forEach((r, i) => {
    const sub = String(r[0]).trim().toUpperCase();
    if (sub) rowOf[sub] = i + 2;
  });
  const ev = SpreadsheetApp.getActive().getSheetByName(EVIDENCE_TAB);
  const today = Utilities.formatDate(new Date(), "Africa/Lagos", "d MMM HH:mm");
  subs.forEach((s) => {
    const evidence = (s.links || []).concat(s.files || []).join("\n").slice(0, 5000);
    let row = rowOf[s.sub];
    const isNew = !row;
    if (isNew) {
      row = nextRow_(sheet, 1);
      sheet.getRange(row, 1, 1, 9).setValues([[s.sub, wat_(s.received), s.talent, s.contact, s.slackId, s.taskId, s.claimId || "", s.level, evidence]]);
      rowOf[s.sub] = row;
    } else {
      sheet.getRange(row, COL.evidence).setValue(evidence);
    }
    sheet.getRange(row, COL.client, 1, 3).setValues([[s.client || "", s.source + (s.entry ? ", free entry" : ""), checkText_(s)]]);

    // The website AI's own decisions on text free entries (never paid work).
    const hr = String(sheet.getRange(row, COL.hr).getValue());
    if (s.status === "approved" && s.aiStatus === "done" && !hr) {
      sheet.getRange(row, COL.hr, 1, 4).setValues([["pass (AI, website)", "Website AI " + today + ": " + s.aiNote, "approved", "Website AI approved free entry " + today + (s.spotCheck ? ". SPOT-CHECK: HR re-open" : "")]]);
      if (s.entry) sheet.getRange(row, COL.amount).setValue("0 (free entry)");
    } else if (s.status === "needs_changes" && s.aiStatus === "done" && !hr) {
      sheet.getRange(row, COL.hr, 1, 2).setValues([["need more (AI, website)", "Website AI " + today + ": " + s.aiNote]]);
    } else if (!isNew && s.status === "in_review" && /^need more \(AI/i.test(hr)) {
      // Resubmitted after the AI's fix request: back to review.
      sheet.getRange(row, COL.hr, 1, 2).setValues([["", "Resubmitted " + today + " (version " + s.version + ")"]]);
    }

    if (ev && (s.items || []).length) {
      const start = nextRow_(ev, s.items.length);
      ev.getRange(start, 1, s.items.length, 4).setValues(s.items.map((it) => [s.sub, s.contact, it.kind, it.raw]));
      const dups = (s.dupOtherTalent || []).concat(s.dupSameTalent || []);
      if (dups.length) ev.getRange(start, 9, s.items.length, 1).setValues(s.items.map(() => ["Website check: same evidence as " + dups.join(", ")]));
      s.items.forEach((it) => acked.items.push(it.id));
    }
    acked.rows.push({ sub: s.sub, version: s.version, updated: s.updated });
  });
}

function setupSubmissionsSync() {
  const sheet = subSheet_();
  sheet.getRange(1, COL.client, 1, 3).setValues([[
    "Client (auto for client orders, e.g. Kelmoor; desks tag good work for a potential client)",
    "Source (auto: Website / TF Work (desk) / App)",
    "Website check (auto: duplicates, AI note, SPOT-CHECK, versions, talent note)",
  ]]);
  sheet.getRange(1, 21, 1, 2).setValues([["SUB numbers →", "Issued by the website from SUB-00400. Desks log TF Work work with log_submission; never type a SUB number"]]);
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === "submissionsTick")
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("submissionsTick").timeBased().everyMinutes(5).create();
  syncTab_();
}
