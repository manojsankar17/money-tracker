// Fills ~60 days of realistic demo data. Run: npm run seed
const db = require("./db");

db.exec("DELETE FROM investments; DELETE FROM earnings;");
const today = new Date();
const dayStr = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };

const invs = [
  ["Initial equipment", "equipment", 60000, 60, "Machines and tools"],
  ["Raw material stock", "raw material", 25000, 58, ""],
  ["Shop rent advance", "rent", 20000, 55, ""],
  ["Social media ads", "marketing", 8000, 40, ""],
  ["Extra raw material", "raw material", 15000, 25, ""],
];
const ins = db.prepare("INSERT INTO investments (title,category,amount,date,notes) VALUES (?,?,?,?,?)");
invs.forEach(([t, c, a, ago, n]) => ins.run(t, c, a, dayStr(ago), n));

const e = db.prepare("INSERT INTO earnings (date,earnings,expenses,notes) VALUES (?,?,?,?)");
for (let ago = 59; ago >= 0; ago--) {
  const trend = 1500 + (60 - ago) * 25;           // business slowly grows
  const noise = (Math.random() - 0.4) * 1200;
  const dip = ago >= 20 && ago <= 26 ? -1200 : 0;  // a bad week
  const earn = Math.max(Math.round(trend + noise + dip), 200);
  const exp = Math.round(500 + Math.random() * 400);
  e.run(dayStr(ago), earn, exp, "");
}
console.log("Seeded demo data.");
