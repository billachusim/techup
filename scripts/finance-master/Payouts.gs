/**
 * Tech Faculty: automated Friday talent payouts (Bill, 4 Dec 2026).
 * Lives in the Finance Master Apps Script project as its own file (Payouts.gs), next to
 * the payouts/task-bank sync code. Same identity-token login as the other syncs: no
 * secret is stored here.
 *
 * Every 15 minutes:
 *  1. syncPayoutHold_: sends the "Payout control" hold cell (B1 = yes holds every send).
 *  1b. rollMissedRuns_: approved rows whose run date passed unpaid move to the next Friday run.
 *  2. lockPayoutRun_: from Thursday 22:30 WAT before a run's pay date, sends the run's
 *     "OK to pay" rows (R = OK, S = 1, Q = that run). The website locks the list on the
 *     first call; later calls only refresh HR/GM clearances (column U) and Fraud log flags.
 *  3. writePayoutResults_: writes paid / failed / rolled results back. Live money only:
 *     J status, K paid on, M Transactions row (a new Transactions row is appended),
 *     N note. Test-mode results go to the "Payout test log" tab, never to these columns.
 *
 * Setup once: run setupPayoutTrigger() (same permissions as the other syncs).
 */
const PAYOUT_BASE = "https://techfaculty.ng";
const PAYOUT_CONTROL = "Payout control";
const PAYOUT_TEST_LOG = "Payout test log";
const CLEARED_HEADER = "Payout check cleared (HR/GM write 'cleared by NAME' after checking a payout warning)";

function payoutsTick() {
  const token = ScriptApp.getIdentityToken();
  if (!token) throw new Error("No identity token: check the appsscript.json scopes (openid, email).");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    rollMissedRuns_();
    lockPayoutRun_(token);
    writePayoutResults_(token);
  } finally {
    lock.releaseLock();
  }
}

function payoutPost_(token, path, body) {
  const res = UrlFetchApp.fetch(PAYOUT_BASE + path, {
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

function controlSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(PAYOUT_CONTROL);
  if (!sh) {
    sh = ss.insertSheet(PAYOUT_CONTROL);
    sh.getRange("A1:B4").setValues([
      ["Hold payouts? (yes / no)", "no"],
      ["Why (who and reason)", ""],
      ["How it works", "Friday payouts send themselves from 10:00 WAT once the Flutterwave wallet holds the locked total plus fees. 'yes' in B1 stops every send at the next check (within 20 minutes). There is no pay button."],
      ["Admin page", "https://techfaculty.ng/admin/payouts"],
    ]);
    sh.getRange("A1:A4").setFontWeight("bold");
    sh.setColumnWidth(1, 220);
    sh.setColumnWidth(2, 520);
  }
  return sh;
}

function holdState_() {
  const sh = controlSheet_();
  const v = String(sh.getRange("B1").getValue()).trim().toLowerCase();
  return { on: v === "yes" || v === "y" || v === "hold", note: String(sh.getRange("B2").getValue()).slice(0, 300) };
}

function watToday_() {
  return Utilities.formatDate(new Date(), "Africa/Lagos", "yyyy-MM-dd");
}

/** True from 22:30 WAT the day before the pay date. */
function lockOpen_(payDate) {
  const opens = new Date(payDate + "T22:30:00+01:00");
  opens.setDate(opens.getDate() - 1);
  return new Date() >= opens;
}

function prSheet_() {
  const sh = SpreadsheetApp.getActive().getSheetByName("Payment requests");
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  if (!head.some((h) => h.indexOf("Payout check cleared") === 0)) {
    sh.getRange(1, head.length + 1).setValue(CLEARED_HEADER).setFontWeight("bold");
  }
  return sh;
}

function prColumns_(head) {
  const low = head.map((h) => String(h).toLowerCase());
  const col = (start) => low.findIndex((h) => h.indexOf(start) === 0);
  return {
    id: col("request id"), payee: col("payee"), role: col("role"), purpose: col("purpose"), amount: col("amount"),
    status: col("status"), paidOn: col("paid on"), txRow: col("transaction row"), notes: col("notes"),
    contact: col("talent email or phone"), run: col("pay run id"), gate: col("pay gate"), runs: col("runs containing"),
    cleared: col("payout check cleared"),
  };
}

function openFraudContacts_() {
  const sh = SpreadsheetApp.getActive().getSheetByName("Fraud log");
  const out = {};
  if (!sh) return out;
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][9]).trim().toLowerCase() !== "open") continue;
    String(v[i][2]).split(/[,;/\s]+/).forEach((p) => {
      const k = contactKey_(p);
      if (k) out[k] = true;
    });
  }
  return out;
}

function contactKey_(v) {
  const s = String(v || "").trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return s;
  const d = s.replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

/** Next Friday on or after today (WAT), as yyyy-MM-dd. */
function nextFriday_() {
  const d = new Date(watToday_() + "T12:00:00+01:00");
  while (d.getUTCDay() !== 5) d.setUTCDate(d.getUTCDate() + 1);
  return Utilities.formatDate(d, "Africa/Lagos", "yyyy-MM-dd");
}

/**
 * Approved rows that missed their run (pay date passed, not paid) move to the next
 * Friday run automatically, so nobody is stranded on an old run tag (Bill, 6 Dec:
 * 7 rows sat on RUN-2026-12-04 after missing it). Paid, confirmed, rejected, held,
 * failed and void rows are left alone; a note is added once per move.
 */
function rollMissedRuns_() {
  const sh = prSheet_();
  const values = sh.getDataRange().getValues();
  const c = prColumns_(values[0]);
  if (c.run < 0 || c.status < 0) return;
  const today = watToday_();
  const next = "RUN-" + nextFriday_();
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const run = String(r[c.run] || "").trim();
    const m = /^RUN-(\d{4}-\d{2}-\d{2})/.exec(run);
    if (!m || m[1] >= today) continue;
    const status = String(r[c.status] || "").trim().toLowerCase();
    if (!/^approved/.test(status)) continue;
    sh.getRange(i + 1, c.run + 1).setValue(next);
    if (c.notes >= 0) {
      const note = String(r[c.notes] || "");
      sh.getRange(i + 1, c.notes + 1).setValue((note ? note + " | " : "") + "Missed " + run + " unpaid; moved to " + next + " automatically (" + today + ").");
    }
  }
}

function lockPayoutRun_(token) {
  const hold = holdState_();
  const sh = prSheet_();
  const values = sh.getDataRange().getValues();
  const c = prColumns_(values[0]);
  const today = watToday_();

  // The nearest run (pay date today or later) with OK rows.
  const runs = {};
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const run = String(r[c.run] || "").trim();
    const m = /^RUN-(\d{4}-\d{2}-\d{2})(-[A-Z])?$/.exec(run);
    if (!m || m[1] < today) continue;
    const gate = String(r[c.gate]).trim();
    // Paid rows stay in the run so the admin page shows them Paid.
    if (!(/^paid$/i.test(gate) || (gate.toUpperCase() === "OK" && Number(r[c.runs]) === 1))) continue;
    (runs[run] = runs[run] || []).push(i);
  }
  // Weekly file mode: rows the CAO has marked paid (after the Flutterwave bulk upload is
  // confirmed) in runs from the last 21 days turn "paid" on the admin Payouts page.
  const since = Utilities.formatDate(new Date(Date.now() - 21 * 86400000), "Africa/Lagos", "yyyy-MM-dd");
  const paidPrIds = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    const m = /^RUN-(\d{4}-\d{2}-\d{2})/.exec(String(r[c.run] || "").trim());
    if (!m || m[1] < since) continue;
    if (/^(paid|confirmed)/i.test(String(r[c.status] || "").trim())) paidPrIds.push(String(r[c.id]).trim());
  }
  const runId = Object.keys(runs).sort()[0];
  if (!runId || !lockOpen_(runId.slice(4, 14))) {
    payoutPost_(token, "/api/talent-payouts-lock", { hold: hold, paidPrIds: paidPrIds });
    return;
  }
  const fraud = openFraudContacts_();
  const rows = runs[runId].map((i) => {
    const r = values[i];
    const contact = String(r[c.contact] || "").trim();
    const cleared = c.cleared >= 0 ? String(r[c.cleared] || "").trim() : "";
    return {
      prId: String(r[c.id]).trim(),
      sheetRow: i + 1,
      contact: contact,
      payee: String(r[c.payee] || ""),
      task: String(r[c.purpose] || ""),
      category: String(r[c.role] || ""),
      amount: r[c.amount],
      fraudOpen: contact.split(/[,;/\s]+/).some((p) => fraud[contactKey_(p)]),
      cleared: /^cleared/i.test(cleared),
      clearedNote: cleared,
    };
  });
  const out = payoutPost_(token, "/api/talent-payouts-lock", { runId: runId, rows: rows, hold: hold, paidPrIds: paidPrIds });
  if (out.locked) Logger.log("Locked %s: %s rows. Unmatched contacts: %s", runId, out.items, JSON.stringify(out.unmatched || []));
}

function writePayoutResults_(token) {
  const res = payoutPost_(token, "/api/talent-payouts-results", {});
  const items = res.items || [];
  if (!items.length) return;
  const ss = SpreadsheetApp.getActive();
  const sh = prSheet_();
  const values = sh.getDataRange().getValues();
  const c = prColumns_(values[0]);
  const rowOf = {};
  for (let i = 1; i < values.length; i++) rowOf[String(values[i][c.id]).trim()] = i + 1;
  const tx = ss.getSheetByName("Transactions");
  const fraudSheet = ss.getSheetByName("Fraud log");
  const acked = [];
  const stamp = Utilities.formatDate(new Date(), "Africa/Lagos", "yyyy-MM-dd HH:mm");

  items.forEach((it) => {
    if (it.mode !== "live") {
      let log = ss.getSheetByName(PAYOUT_TEST_LOG);
      if (!log) {
        log = ss.insertSheet(PAYOUT_TEST_LOG);
        log.appendRow(["Logged at", "Run", "Request", "Payee", "Result", "Amount (NGN)", "Fee (ours)", "Reason", "Flutterwave transfer id", "Reference"]);
        log.getRange("1:1").setFontWeight("bold");
      }
      log.appendRow([stamp, it.runId, it.prId, it.payee, it.status, it.amount, it.fee, it.failure || "", it.transferId || "", it.reference]);
      acked.push(it.id);
      return;
    }
    const row = rowOf[it.prId];
    if (!row) return; // row moved or deleted: leave unacked so the CAO sees it on the admin page
    const note = String(sh.getRange(row, c.notes + 1).getValue());
    if (it.status === "paid") {
      const day = it.paidAt ? Utilities.formatDate(new Date(it.paidAt), "Africa/Lagos", "yyyy-MM-dd") : watToday_();
      tx.appendRow([day, "Flutterwave wallet", "out", it.amount, it.payee, "Talent pay (automated payout)", it.prId, "Thursday pay review (auto)", "Flutterwave transfer " + it.transferId, "Automated Friday payout " + it.runId + ". Fee N" + (it.fee || 0) + " paid by Tech Faculty on top; talent received the full amount.", day.slice(0, 7)]);
      if (it.fee) tx.appendRow([day, "Flutterwave wallet", "out", it.fee, "Flutterwave", "Transfer fees", it.prId, "", "Flutterwave transfer " + it.transferId, "Fee for " + it.prId, day.slice(0, 7)]);
      const txRow = tx.getLastRow() - (it.fee ? 1 : 0);
      sh.getRange(row, c.status + 1).setValue("paid");
      sh.getRange(row, c.paidOn + 1).setValue(day);
      sh.getRange(row, c.txRow + 1).setValue("Transactions row " + txRow);
      sh.getRange(row, c.notes + 1).setValue((note ? note + " | " : "") + "PAID by automated payout " + it.runId + " (" + stamp + ", Flutterwave " + it.transferId + ").");
    } else if (it.status === "failed") {
      sh.getRange(row, c.status + 1).setValue(("failed: " + (it.failure || "no reason")).slice(0, 250));
      sh.getRange(row, c.notes + 1).setValue((note ? note + " | " : "") + "Automated payout " + it.runId + " FAILED " + stamp + ": " + (it.failure || "") + ". Not retried automatically; CAO re-queues.");
    } else if (it.status === "rolled") {
      sh.getRange(row, c.notes + 1).setValue((note ? note + " | " : "") + "Not paid in " + it.runId + " (still waiting at Friday 21:00); moves to next week's run automatically on Saturday.");
    }
    if (it.bankChangesFlag && fraudSheet) {
      fraudSheet.appendRow([watToday_(), it.payee, "", "", "other: more than 2 bank account changes in 30 days (automated payout gate, " + it.prId + ")", "https://techfaculty.ng/admin/payouts", "auto", "paid amount held", "", "open"]);
    }
    acked.push(it.id);
  });

  // Pay runs: mark a finished live run paid.
  const pr = ss.getSheetByName("Pay runs");
  (res.runs || []).forEach((run) => {
    if (run.mode !== "live" || run.status !== "done" || !pr) return;
    const v = pr.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      if (String(v[i][0]).trim() === run.id && String(v[i][7]).trim() !== "paid") {
        pr.getRange(i + 1, 7).setValue(stamp + " WAT (automated payout)");
        pr.getRange(i + 1, 8).setValue("paid");
      }
    }
  });

  if (acked.length) payoutPost_(token, "/api/talent-payouts-results", { ack: acked });
}

function setupPayoutTrigger() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === "payoutsTick")
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("payoutsTick").timeBased().everyMinutes(15).create();
  controlSheet_();
  prSheet_();
}
