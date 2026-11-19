process.env.DB_FILE = ":memory:";
const test = require("node:test");
const assert = require("node:assert");
const app = require("./server");

let server, base;
test.before(() => { server = app.listen(0); base = `http://localhost:${server.address().port}`; });
test.after(() => server.close());

const post = (p, body) => fetch(base + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

test("health", async () => {
  assert.strictEqual((await (await fetch(base + "/api/health")).json()).status, "ok");
});

test("rejects bad investment", async () => {
  assert.strictEqual((await post("/api/investments", { title: "x", amount: -5, date: "2026-01-01" })).status, 400);
});

test("summary maths", async () => {
  await post("/api/investments", { title: "Machine", amount: 1000, date: "2026-01-01" });
  await post("/api/earnings", { date: "2026-01-02", earnings: 800, expenses: 200 });
  await post("/api/earnings", { date: "2026-01-02", earnings: 900, expenses: 200 }); // upsert same date
  const s = await (await fetch(base + "/api/summary")).json();
  assert.strictEqual(s.totalInvested, 1000);
  assert.strictEqual(s.netProfit, 700);
  assert.strictEqual(s.roiPercent, 70);
  assert.strictEqual(s.remainingToBreakEven, 300);
  assert.strictEqual((await (await fetch(base + "/api/earnings")).json()).length, 1);
});
