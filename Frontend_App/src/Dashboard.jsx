import { useEffect, useState } from "react";
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ReferenceLine,
} from "recharts";
import { api, money } from "./api.js";

const RANGES = [["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["all", "All"]];
const PIE = ["#1f7a4d", "#d49a2a", "#3b6ea5", "#b4402f", "#7a6bb0"];
const short = (d) => d.slice(5);
const tip = (v) => money(v);

function Change({ label, data }) {
  const c = data.changePercent;
  const up = (c ?? 0) >= 0;
  return (
    <div className="card">
      <span>{label}</span>
      <b className={up ? "in" : "out"}>{money(data.current)}</b>
      <small className={up ? "in" : "out"}>
        {c === null ? "no previous data" : `${up ? "▲" : "▼"} ${Math.abs(c)}% vs previous`}
      </small>
    </div>
  );
}

export default function Dashboard({ refreshKey }) {
  const [range, setRange] = useState("30");
  const [sum, setSum] = useState(null);
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [cats, setCats] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/summary"), api.get("/charts/daily?range=" + range),
      api.get("/charts/monthly"), api.get("/charts/categories"),
    ]).then(([s, d, m, c]) => { setSum(s); setDaily(d); setMonthly(m); setCats(c); setError(""); })
      .catch((e) => setError(e.message));
  }, [range, refreshKey]);

  if (error) return <p className="err">Can't load the dashboard: {error}</p>;
  if (!sum) return <p className="muted">Loading…</p>;

  const profitUp = sum.netProfit >= 0;
  const empty = daily.length === 0;

  return (
    <>
      <section className="cards">
        <div className="card"><span>Total invested</span><b>{money(sum.totalInvested)}</b></div>
        <div className="card"><span>Total earnings</span><b>{money(sum.totalEarnings)}</b></div>
        <div className="card"><span>Total expenses</span><b>{money(sum.totalExpenses)}</b></div>
        <div className="card">
          <span>Net profit / loss</span>
          <b className={profitUp ? "in" : "out"}>{profitUp ? "▲" : "▼"} {money(sum.netProfit)}</b>
        </div>
        <div className="card">
          <span>ROI</span>
          <b className={sum.roiPercent >= 0 ? "in" : "out"}>{sum.roiPercent}%</b>
        </div>
        <div className="card">
          <span>{sum.brokeEven ? "Break-even" : "Left to break even"}</span>
          <b className={sum.brokeEven ? "in" : ""}>{sum.brokeEven ? "Reached" : money(sum.remainingToBreakEven)}</b>
        </div>
        <Change label="Last 7 days profit" data={sum.week} />
        <Change label="Last 30 days profit" data={sum.month} />
      </section>

      <div className="range">
        {RANGES.map(([v, l]) => (
          <button key={v} className={range === v ? "on" : ""} onClick={() => setRange(v)}>{l}</button>
        ))}
      </div>

      {empty ? (
        <p className="empty-box">No earnings yet. Add a daily entry in the Earnings tab, or run <code>npm run seed</code> in the backend for demo data.</p>
      ) : (
        <section className="charts">
          <div className="panel">
            <h3>Earnings vs expenses</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e7e1" />
                <XAxis dataKey="date" tickFormatter={short} fontSize={12} />
                <YAxis fontSize={12} tickFormatter={(v) => v / 1000 + "k"} />
                <Tooltip formatter={tip} /><Legend />
                <Line type="monotone" dataKey="earnings" name="Earnings" stroke="#1f7a4d" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#b4402f" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="panel">
            <h3>Net position (profit minus money invested)</h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e7e1" />
                <XAxis dataKey="date" tickFormatter={short} fontSize={12} />
                <YAxis fontSize={12} tickFormatter={(v) => v / 1000 + "k"} />
                <Tooltip formatter={tip} /><Legend />
                <ReferenceLine y={0} stroke="#6b756f" strokeDasharray="4 4" label={{ value: "break-even", fontSize: 11, fill: "#6b756f" }} />
                <Area type="monotone" dataKey="netPosition" name="Net position" stroke="#3b6ea5" fill="#3b6ea5" fillOpacity={0.2} />
                <Area type="monotone" dataKey="cumulativeProfit" name="Cumulative profit" stroke="#1f7a4d" fill="#1f7a4d" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="panel">
            <h3>Daily profit</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e7e1" />
                <XAxis dataKey="date" tickFormatter={short} fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={tip} />
                <ReferenceLine y={0} stroke="#6b756f" />
                <Bar dataKey="profit" name="Profit">
                  {daily.map((d, i) => <Cell key={i} fill={d.profit >= 0 ? "#1f7a4d" : "#b4402f"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="panel">
            <h3>Monthly earnings vs expenses</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e7e1" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} tickFormatter={(v) => v / 1000 + "k"} />
                <Tooltip formatter={tip} /><Legend />
                <Bar dataKey="earnings" name="Earnings" fill="#1f7a4d" />
                <Bar dataKey="expenses" name="Expenses" fill="#b4402f" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="panel">
            <h3>Investment by category</h3>
            {cats.length === 0 ? <p className="muted">No investments yet.</p> : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={cats} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                    {cats.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                  </Pie>
                  <Tooltip formatter={tip} /><Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      )}
    </>
  );
}
