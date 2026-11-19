import { useEffect, useState } from "react";
import { api, money } from "./api.js";

const today = () => new Date().toISOString().slice(0, 10);
const CATS = ["equipment", "raw material", "rent", "marketing", "other"];

const CONFIG = {
  investments: {
    path: "/investments",
    blank: () => ({ title: "", category: "equipment", amount: "", date: today(), notes: "" }),
    columns: [
      ["Date", (r) => r.date], ["Title", (r) => r.title], ["Category", (r) => r.category],
      ["Amount", (r) => money(r.amount), "r"],
    ],
  },
  earnings: {
    path: "/earnings",
    blank: () => ({ date: today(), earnings: "", expenses: "", notes: "" }),
    columns: [
      ["Date", (r) => r.date], ["Earnings", (r) => money(r.earnings), "r"],
      ["Expenses", (r) => money(r.expenses), "r"],
      ["Profit", (r) => <span className={r.profit >= 0 ? "in" : "out"}>{r.profit >= 0 ? "▲" : "▼"} {money(r.profit)}</span>, "r"],
    ],
  },
};

export default function Manager({ kind, onChange }) {
  const cfg = CONFIG[kind];
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(cfg.blank());
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.get(cfg.path).then(setRows).catch((e) => setError(e.message));
  useEffect(() => { setForm(cfg.blank()); setEditId(null); setError(""); load(); }, [kind]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      if (editId) await api.put(`${cfg.path}/${editId}`, form);
      else await api.post(cfg.path, form);
      setForm(cfg.blank()); setEditId(null);
      await load(); onChange();
    } catch (err) { setError(err.message); }
  }

  async function remove(r) {
    if (!window.confirm("Delete this entry?")) return;
    await api.del(`${cfg.path}/${r.id}`);
    await load(); onChange();
  }

  function edit(r) {
    const { id, profit, ...rest } = r;
    setForm(rest); setEditId(id); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <form className="form" onSubmit={submit}>
        {kind === "investments" ? (
          <>
            <label>Title<input value={form.title} onChange={set("title")} placeholder="e.g. Machine purchase" /></label>
            <label>Category
              <select value={form.category} onChange={set("category")}>
                {CATS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Amount (₹)<input type="number" min="0" step="0.01" value={form.amount} onChange={set("amount")} /></label>
            <label>Date<input type="date" value={form.date} onChange={set("date")} /></label>
          </>
        ) : (
          <>
            <label>Date<input type="date" value={form.date} onChange={set("date")} /></label>
            <label>Earnings (₹)<input type="number" min="0" step="0.01" value={form.earnings} onChange={set("earnings")} /></label>
            <label>Expenses (₹)<input type="number" min="0" step="0.01" value={form.expenses} onChange={set("expenses")} /></label>
          </>
        )}
        <label className="wide">Notes<input value={form.notes} onChange={set("notes")} placeholder="Optional" /></label>
        <div className="actions">
          <button>{editId ? "Save changes" : kind === "investments" ? "Add investment" : "Save day"}</button>
          {editId && <button type="button" className="ghost" onClick={() => { setEditId(null); setForm(cfg.blank()); }}>Cancel</button>}
        </div>
      </form>
      {error && <p className="err">{error}</p>}

      <div className="tablewrap">
        <table>
          <thead>
            <tr>{cfg.columns.map(([h, , cls]) => <th key={h} className={cls}>{h}</th>)}<th></th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={cfg.columns.length + 1} className="empty">Nothing here yet. Use the form above to add your first entry.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                {cfg.columns.map(([h, fn, cls]) => <td key={h} className={cls}>{fn(r)}</td>)}
                <td className="r">
                  <button className="link" onClick={() => edit(r)}>Edit</button>
                  <button className="link danger" onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
