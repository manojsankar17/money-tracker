const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(new Date(d));
const bad = (res, msg) => res.status(400).json({ error: msg });
const iso = (d) => d.toISOString().slice(0, 10);
const round = (n) => Math.round(n * 100) / 100;

app.get("/api/health", (_q, res) => res.json({ status: "ok" }));

/* ---------- investments ---------- */
const invCheck = (b) => {
  if (!b.title?.trim()) return "title is required";
  if (!(Number(b.amount) > 0)) return "amount must be positive";
  if (!isDate(b.date)) return "date must be YYYY-MM-DD";
};

app.get("/api/investments", (_q, res) =>
  res.json(db.prepare("SELECT * FROM investments ORDER BY date DESC, id DESC").all()));

app.post("/api/investments", (req, res) => {
  const err = invCheck(req.body); if (err) return bad(res, err);
  const { title, category = "other", amount, date, notes = "" } = req.body;
  const r = db.prepare("INSERT INTO investments (title,category,amount,date,notes) VALUES (?,?,?,?,?)")
    .run(title.trim(), category, Number(amount), date, notes);
  res.status(201).json(db.prepare("SELECT * FROM investments WHERE id=?").get(r.lastInsertRowid));
});

app.put("/api/investments/:id", (req, res) => {
  const err = invCheck(req.body); if (err) return bad(res, err);
  const { title, category = "other", amount, date, notes = "" } = req.body;
  const r = db.prepare("UPDATE investments SET title=?,category=?,amount=?,date=?,notes=? WHERE id=?")
    .run(title.trim(), category, Number(amount), date, notes, req.params.id);
  if (!r.changes) return res.status(404).json({ error: "not found" });
  res.json(db.prepare("SELECT * FROM investments WHERE id=?").get(req.params.id));
});

app.delete("/api/investments/:id", (req, res) => {
  db.prepare("DELETE FROM investments WHERE id=?").run(req.params.id);
  res.status(204).end();
});

/* ---------- earnings (one row per date, upsert) ---------- */
const earnCheck = (b) => {
  if (!isDate(b.date)) return "date must be YYYY-MM-DD";
  if (!(Number(b.earnings) >= 0) || b.earnings === "" || b.earnings == null) return "earnings must be 0 or more";
  if (Number(b.expenses || 0) < 0) return "expenses cannot be negative";
};

app.get("/api/earnings", (_q, res) =>
  res.json(db.prepare("SELECT *, (earnings - expenses) AS profit FROM earnings ORDER BY date DESC").all()));

app.post("/api/earnings", (req, res) => {
  const err = earnCheck(req.body); if (err) return bad(res, err);
  const { date, earnings, expenses = 0, notes = "" } = req.body;
  db.prepare(`INSERT INTO earnings (date,earnings,expenses,notes) VALUES (?,?,?,?)
    ON CONFLICT(date) DO UPDATE SET earnings=excluded.earnings, expenses=excluded.expenses, notes=excluded.notes`)
    .run(date, Number(earnings), Number(expenses), notes);
  res.status(201).json(db.prepare("SELECT *, (earnings - expenses) AS profit FROM earnings WHERE date=?").get(date));
});

app.put("/api/earnings/:id", (req, res) => {
  const err = earnCheck(req.body); if (err) return bad(res, err);
  const { date, earnings, expenses = 0, notes = "" } = req.body;
  try {
    const r = db.prepare("UPDATE earnings SET date=?,earnings=?,expenses=?,notes=? WHERE id=?")
      .run(date, Number(earnings), Number(expenses), notes, req.params.id);
    if (!r.changes) return res.status(404).json({ error: "not found" });
  } catch { return bad(res, "another entry already exists for that date"); }
  res.json(db.prepare("SELECT *, (earnings - expenses) AS profit FROM earnings WHERE id=?").get(req.params.id));
});

app.delete("/api/earnings/:id", (req, res) => {
  db.prepare("DELETE FROM earnings WHERE id=?").run(req.params.id);
  res.status(204).end();
});

/* ---------- summary ---------- */
function periodSum(from, to) {
  const r = db.prepare(
    "SELECT COALESCE(SUM(earnings-expenses),0) p FROM earnings WHERE date BETWEEN ? AND ?").get(from, to);
  return r.p;
}
const pct = (cur, prev) => (prev === 0 ? (cur === 0 ? 0 : null) : round(((cur - prev) / Math.abs(prev)) * 100));

app.get("/api/summary", (_q, res) => {
  const inv = db.prepare("SELECT COALESCE(SUM(amount),0) t FROM investments").get().t;
  const e = db.prepare("SELECT COALESCE(SUM(earnings),0) e, COALESCE(SUM(expenses),0) x FROM earnings").get();
  const profit = e.e - e.x;
  const last = db.prepare("SELECT MAX(date) d FROM earnings").get().d;
  const ref = last ? new Date(last) : new Date();
  const day = (n) => { const d = new Date(ref); d.setUTCDate(d.getUTCDate() - n); return iso(d); };

  const thisWeek = periodSum(day(6), iso(ref)), lastWeek = periodSum(day(13), day(7));
  const thisMonth = periodSum(day(29), iso(ref)), lastMonth = periodSum(day(59), day(30));

  res.json({
    totalInvested: round(inv),
    totalEarnings: round(e.e),
    totalExpenses: round(e.x),
    netProfit: round(profit),
    roiPercent: inv ? round((profit / inv) * 100) : 0,
    remainingToBreakEven: round(Math.max(inv - profit, 0)),
    brokeEven: inv > 0 && profit >= inv,
    week: { current: round(thisWeek), previous: round(lastWeek), changePercent: pct(thisWeek, lastWeek) },
    month: { current: round(thisMonth), previous: round(lastMonth), changePercent: pct(thisMonth, lastMonth) },
  });
});

/* ---------- charts ---------- */
app.get("/api/charts/daily", (req, res) => {
  const range = req.query.range === "all" ? null : parseInt(req.query.range || "30", 10);
  const from = req.query.from, to = req.query.to;
  const rows = db.prepare("SELECT date, earnings, expenses FROM earnings ORDER BY date").all();
  const invs = db.prepare("SELECT date, amount FROM investments ORDER BY date").all();

  let cumProfit = 0, i = 0, cumInv = 0;
  const all = rows.map((r) => {
    while (i < invs.length && invs[i].date <= r.date) cumInv += invs[i++].amount;
    const profit = r.earnings - r.expenses;
    cumProfit += profit;
    return { date: r.date, earnings: r.earnings, expenses: r.expenses, profit: round(profit),
      cumulativeProfit: round(cumProfit), netPosition: round(cumProfit - cumInv) };
  });

  let out = all;
  if (from && to) out = all.filter((r) => r.date >= from && r.date <= to);
  else if (range) out = all.slice(-range);
  res.json(out);
});

app.get("/api/charts/monthly", (_q, res) => {
  res.json(db.prepare(`
    SELECT substr(date,1,7) AS month, SUM(earnings) AS earnings, SUM(expenses) AS expenses,
           SUM(earnings-expenses) AS profit
    FROM earnings GROUP BY month ORDER BY month`).all());
});

app.get("/api/charts/categories", (_q, res) => {
  res.json(db.prepare(
    "SELECT category AS name, SUM(amount) AS value FROM investments GROUP BY category ORDER BY value DESC").all());
});

/* ---------- csv export ---------- */
app.get("/api/export.csv", (_q, res) => {
  const inv = db.prepare("SELECT * FROM investments ORDER BY date").all();
  const ear = db.prepare("SELECT * FROM earnings ORDER BY date").all();
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = ["INVESTMENTS", "date,title,category,amount,notes",
    ...inv.map((r) => [r.date, q(r.title), r.category, r.amount, q(r.notes)].join(",")),
    "", "EARNINGS", "date,earnings,expenses,profit,notes",
    ...ear.map((r) => [r.date, r.earnings, r.expenses, r.earnings - r.expenses, q(r.notes)].join(","))];
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=business-tracker.csv");
  res.send(lines.join("\n"));
});

const path = require("path");
const fs = require("fs");
const pub = path.join(__dirname, "public");
if (fs.existsSync(pub)) {
  app.use(express.static(pub));
  app.get(/^\/(?!api).*/, (_q, res) => res.sendFile(path.join(pub, "index.html")));
}

const port = process.env.PORT || 3000;
if (require.main === module) app.listen(port, () => console.log(`API running on :${port}`));
module.exports = app;
