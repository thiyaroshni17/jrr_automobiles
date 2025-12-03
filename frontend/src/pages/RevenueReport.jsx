import React, { useContext, useEffect, useState } from "react";
import {AppContent} from "../context/context";
import assets from "../assets/assets";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function RevenueReportPage() {
  const { backendurl } = useContext(AppContent);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  const monthNames = [
    "",
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const loadReport = async () => {
    setLoading(true);
    setErr("");
    try {
      const baseUrl = backendurl || import.meta.env.VITE_BACKEND_URL || "http://localhost:3000/jrr";
      const apiUrl = `${baseUrl}/revenue-report?year=${year}&month=${month}`;
      console.log("API URL:", apiUrl);
      
      const res = await axios.get(apiUrl);
      console.log("API Response:", res.data);
      
      // The backend returns the data directly, not wrapped in a 'data' property
      setData(res.data || null);
    } catch (e) {
      console.error("API Error:", e);
      setErr(e?.response?.data?.message || e?.message || "Failed to load revenue report");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (type, value) => {
    if (type === "year") setYear(value);
    if (type === "month") setMonth(value);
  };

  const handleApply = () => {
    loadReport();
  };

  const fmt = (n) =>
    typeof n === "number" ? n.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "0";
  const onDashboard = () => navigate("/home");

  return (
    <div
      className="revenue-page"
      style={{
        "--bg": "#ffffff",
        "--panel": "#f6f7f9",
        "--text": "#0f172a",
        "--muted": "#475569",
        "--border": "#e5e7eb",
        "--brand": "#0ea5e9",
        "--btn": "#0ea5e9",
        "--btn-contrast": "#ffffff",
        "--danger": "#ef4444",
        "--shadow":
          "0 1px 2px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.1)",
      }}
    >
      <style>{`
        .revenue-page { min-height: 100vh; background: var(--bg); color: var(--text); padding: 16px 20px 32px; }
        .topbar { display: grid; grid-template-columns: 1fr auto; align-items: center; margin-bottom: 12px; gap: 12px; }
        .header-actions { display: flex; align-items: center; gap: 8px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .logo { height: 44px; width: auto; object-fit: contain; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25)); }
        .company { font-size: 18px; font-weight: 800; }
        .subtitle { font-size: 12px; color: var(--muted); }
        .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; box-shadow: var(--shadow); margin-bottom: 14px; }
        .filter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; align-items: end; }
        .row { display: flex; flex-direction: column; gap: 6px; }
        .row label { font-size: 12px; color: var(--muted); }
        .row select, .row input { height: 40px; border-radius: 10px; border: 1px solid var(--border); padding: 0 12px; background: var(--bg); color: var(--text); }
        .btn { border-radius: 10px; padding: 10px 14px; font-weight: 600; cursor: pointer; border: 1px solid transparent; background: var(--btn); color: var(--btn-contrast); }
        .btn:hover { filter: brightness(0.95); }
        .btn-outline { background: transparent; color: var(--btn); border-color: var(--btn); }
        .btn-outline:hover { background: rgba(14,165,233,0.1); }
        .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-top: 10px; }
        .card { background: white; border-radius: 14px; border: 1px solid var(--border); padding: 12px 14px; box-shadow: var(--shadow); }
        .card-title { font-size: 12px; color: var(--muted); margin-bottom: 4px; }
        .card-value { font-size: 18px; font-weight: 700; }
        .card-sub { font-size: 11px; color: var(--muted); margin-top: 2px; }
        .metrics-table { width: 100%; border-collapse: collapse; margin-top: 14px; }
        .metrics-table th, .metrics-table td { border: 1px solid var(--border); padding: 8px 6px; text-align: left; }
        .metrics-table th { background: rgba(14,165,233,0.1); font-weight: 600; }
        .empty-state { text-align: center; padding: 24px 10px; color: var(--muted); }
        @media (max-width: 920px) {
          .metrics-table { font-size: 13px; }
          .metrics-table th, .metrics-table td { padding: 6px 4px; }
        }
      `}</style>

      <div className="topbar">
        <div className="brand">
          <img
            src={assets.logo}
            alt="JRR Automobiles"
            className="logo"
            height="56"
            draggable="false"
          />
          <div>
            <div className="company">JRR Automobiles</div>
            <div className="subtitle">
              Revenue Report – {monthNames[month]} {year}
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-outline" onClick={onDashboard}>← Dashboard</button>
        </div>
      </div>

      {err && (
        <div className="panel" style={{ color: "#ef4444" }}>
          {err}
        </div>
      )}

      <div className="panel">
        {/* Filters */}
        <div className="filter-grid">
          <div className="row">
            <label>Year</label>
            <input
              type="number"
              value={year}
              onChange={(e) =>
                handleFilterChange("year", parseInt(e.target.value || "0", 10))
              }
              min="2000"
              max="2100"
            />
          </div>
          <div className="row">
            <label>Month</label>
            <select
              value={month}
              onChange={(e) =>
                handleFilterChange("month", parseInt(e.target.value, 10))
              }
            >
              {monthNames.map(
                (name, idx) =>
                  idx > 0 && (
                    <option key={idx} value={idx}>
                      {name}
                    </option>
                  )
              )}
            </select>
          </div>
          <div className="row">
            <button
              className="btn"
              type="button"
              onClick={loadReport}
              style={{ marginTop: "18px" }}
              disabled={loading}
            >
              {loading ? "Loading..." : "Load Report"}
            </button>
          </div>
        </div>

        {/* Main content */}
        {loading ? (
          <div className="empty-state">Loading revenue report...</div>
        ) : !data ? (
          <div className="empty-state">No data to display.</div>
        ) : (
          <>
            {/* Summary cards */}
            <div className="cards">
              <div className="card">
                <div className="card-title">Monthly Income</div>
                <div className="card-value">₹{fmt(data.monthlyIncome)}</div>
                <div className="card-sub">
                  WW: ₹{fmt(data.wwIncome)} | B/S: ₹{fmt(data.bsIncome)}
                </div>
              </div>
              <div className="card">
                <div className="card-title">Monthly Expense</div>
                <div className="card-value">₹{fmt(data.monthlyExpense)}</div>
                <div className="card-sub">From Petty Cash</div>
              </div>
              <div className="card">
                <div className="card-title">Profit</div>
                <div
                  className="card-value"
                  style={{
                    color: data.profit < 0 ? "#ef4444" : "#16a34a",
                  }}
                >
                  ₹{fmt(data.profit)}
                </div>
                <div className="card-sub">
                  Income − Expense
                </div>
              </div>
              <div className="card">
                <div className="card-title">Jobcards & Bills</div>
                <div className="card-value">{fmt(data.jobcardCount)}</div>
                <div className="card-sub">
                  Jobcards | Bill copies: {fmt(data.billCopyCount)}
                </div>
              </div>
              <div className="card">
                <div className="card-title">Water Wash Entries</div>
                <div className="card-value">{fmt(data.wwEntryCount)}</div>
                <div className="card-sub">Total entries in W/W collection</div>
              </div>
            </div>

            {/* Metrics table for clarity */}
            <table className="metrics-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Monthly Income</td>
                  <td>₹{fmt(data.monthlyIncome)}</td>
                </tr>
                <tr>
                  <td>Monthly Expense</td>
                  <td>₹{fmt(data.monthlyExpense)}</td>
                </tr>
                <tr>
                  <td>Profit</td>
                  <td
                    style={{
                      color: data.profit < 0 ? "#ef4444" : "#16a34a",
                      fontWeight: 600,
                    }}
                  >
                    ₹{fmt(data.profit)}
                  </td>
                </tr>
                <tr>
                  <td>No. of vehicles serviced (Bodyshop & mechanic)</td>
                  <td>{fmt(data.jobcardCount)}</td>
                </tr>
                <tr>
                  <td>No. of Bill Copies printed</td>
                  <td>{fmt(data.billCopyCount)}</td>
                </tr>
                <tr>
                  <td>Income from water wash</td>
                  <td>₹{fmt(data.wwIncome)}</td>
                </tr>
                <tr>
                  <td>Income from Bodyshop and Mechanic</td>
                  <td>₹{fmt(data.bsIncome)}</td>
                </tr>
                <tr>
                  <td>No. of vehicles serviced (Water Wash)</td>
                  <td>{fmt(data.wwEntryCount)}</td>
                </tr>
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}
