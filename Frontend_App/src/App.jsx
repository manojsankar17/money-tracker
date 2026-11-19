import { useState } from "react";
import Dashboard from "./Dashboard.jsx";
import Manager from "./Manager.jsx";

const TABS = [["dashboard", "Dashboard"], ["investments", "Investments"], ["earnings", "Earnings"]];

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);
  const bump = () => setRefreshKey((k) => k + 1);

  return (
    <main className="wrap">
      <header>
        <h1>Business Tracker</h1>
        <a className="export" href="/api/export.csv">Export CSV</a>
      </header>
      <nav>
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      {tab === "dashboard" && <Dashboard refreshKey={refreshKey} />}
      {tab === "investments" && <Manager kind="investments" onChange={bump} />}
      {tab === "earnings" && <Manager kind="earnings" onChange={bump} />}
    </main>
  );
}
