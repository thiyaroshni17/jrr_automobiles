import React, { useContext, useEffect, useState } from "react";
import {AppContent} from "../context/context";
import assets from "../assets/assets";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function SalaryReportPage() {
   const { backendurl } = useContext(AppContent);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1); // 1-12
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [report, setReport] = useState([]);
  const navigate = useNavigate();


  const loadReport = async () => {
    setLoading(true);
    setErr("");
    try {
      // Use the correct API path with /jrr prefix
      // Fallback to localhost if backendurl is not set
      const baseUrl = backendurl || import.meta.env.VITE_BACKEND_URL || "http://localhost:3000/jrr";
      const apiUrl = `${baseUrl}/salary-report?year=${year}&month=${month}`;
      console.log("API URL:", apiUrl);
      const res = await axios.get(apiUrl);
      console.log("API Response:", res.data);
      setReport(res.data.data || []);
    } catch (e) {
      console.error("API Error:", e);
      setErr(e?.response?.data?.message || e?.message || "Failed to load report");
      setReport([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const monthNames = [
    "",
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const handleFilterChange = (type, value) => {
    if (type === "year") setYear(value);
    if (type === "month") setMonth(value);
  };

  const handleApply = () => {
    loadReport();
  };
const onDashboard = () => navigate("/home");
  return (
    <div
      className="salary-page"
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
        .salary-page { min-height: 100vh; background: var(--bg); color: var(--text); padding: 16px 20px 32px; }
        .topbar { display: grid; grid-template-columns: 1fr auto; align-items: center; margin-bottom: 12px; gap: 12px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .logo { height: 44px; width: auto; object-fit: contain; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25)); }
        .company { font-size: 18px; font-weight: 800; }
        .subtitle { font-size: 12px; color: var(--muted); }
        .actions { display: flex; align-items: center; gap: 10px; }
        .btn, .btn-ghost { border-radius: 10px; padding: 10px 14px; font-weight: 600; cursor: pointer; border: 1px solid transparent; }
        .btn { background: var(--btn); color: var(--btn-contrast); }
        .btn:hover { filter: brightness(0.95); }
        .btn-outline { background: transparent; color: var(--btn); border-color: var(--btn); }
        .btn-outline:hover { background: rgba(14,165,233,0.1); }
        .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; box-shadow: var(--shadow); margin-bottom: 14px; }
        .filter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; align-items: end; }
        .row { display: flex; flex-direction: column; gap: 6px; }
        .row label { font-size: 12px; color: var(--muted); }
        .row select, .row input { height: 40px; border-radius: 10px; border: 1px solid var(--border); padding: 0 12px; background: var(--bg); color: var(--text); }
        .summary-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-top: 12px; }
        .summary-card { background: white; border-radius: 14px; border: 1px solid var(--border); padding: 14px; box-shadow: var(--shadow); }
        .summary-title { font-size: 12px; color: var(--muted); margin-bottom: 6px; }
        .summary-value { font-size: 20px; font-weight: 700; }
        .summary-sub { font-size: 11px; color: var(--muted); margin-top: 4px; }
        .staff-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; margin-top: 12px; }
        .staff-card { background: white; border-radius: 14px; border: 1px solid var(--border); padding: 14px; box-shadow: var(--shadow); }
        .staff-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
        .staff-name { font-weight: 700; font-size: 16px; }
        .staff-role { font-size: 12px; color: var(--muted); background: rgba(14,165,233,0.1); color: #0284c7; padding: 2px 8px; border-radius: 999px; }
        .salary-details { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin: 10px 0; }
        .detail-item { background: var(--bg); border-radius: 10px; padding: 10px; border: 1px solid var(--border); }
        .detail-label { font-size: 11px; color: var(--muted); }
        .detail-value { font-size: 16px; font-weight: 700; margin-top: 4px; }
        .balance-positive { color: #16a34a; font-weight: 700; }
        .balance-negative { color: #ef4444; font-weight: 700; }
        .advance-section { margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border); }
        .advance-title { font-size: 12px; color: var(--muted); margin-bottom: 8px; font-weight: 600; }
        .advance-list { display: grid; gap: 8px; }
        .advance-item { display: flex; justify-content: space-between; align-items: center; padding: 8px; background: var(--bg); border-radius: 10px; border: 1px solid var(--border); }
        .advance-date { font-size: 12px; color: var(--muted); }
        .advance-amount { font-weight: 600; color: #ef4444; }
        .advance-reason { font-size: 12px; color: var(--muted); }
        .empty-state { text-align: center; padding: 24px 10px; color: var(--muted); }
        .table-toggle { margin-top: 10px; text-align: center; }
        .btn-toggle { background: transparent; color: var(--btn); border: 1px solid var(--btn); border-radius: 8px; padding: 6px 12px; font-weight: 600; cursor: pointer; }
        .btn-toggle:hover { background: rgba(14,165,233,0.1); }
        @media (max-width: 920px) {
          .salary-details { grid-template-columns: repeat(2, 1fr); }
          .staff-grid { grid-template-columns: 1fr; }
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
              Salary Report – {monthNames[month]} {year}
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
              onClick={handleApply}
              style={{ marginTop: "18px" }}
              disabled={loading}
            >
              {loading ? "Loading..." : "Load Report"}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading salary report...</div>
        ) : report.length === 0 ? (
          <div className="empty-state">
            No records found for this month.
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="summary-cards">
              <div className="summary-card">
                <div className="summary-title">Total Employees</div>
                <div className="summary-value">{report.length}</div>
                <div className="summary-sub">Staff members in this month</div>
              </div>
              <div className="summary-card">
                <div className="summary-title">Total Gross Pay</div>
                <div className="summary-value">₹{report.reduce((sum, r) => sum + r.grossPay, 0).toFixed(2)}</div>
                <div className="summary-sub">Sum of all gross salaries</div>
              </div>
              <div className="summary-card">
                <div className="summary-title">Total Advances</div>
                <div className="summary-value">₹{report.reduce((sum, r) => sum + r.totalAdvance, 0).toFixed(2)}</div>
                <div className="summary-sub">Total advance payments</div>
              </div>
              <div className="summary-card">
                <div className="summary-title">Net Payable</div>
                <div className="summary-value">₹{report.reduce((sum, r) => sum + r.balance, 0).toFixed(2)}</div>
                <div className="summary-sub">Gross - Advances</div>
              </div>
            </div>

            {/* Staff Details Grid */}
            <div className="staff-grid">
              {report.map((row) => (
                <div key={row.staffMongoId} className="staff-card">
                  <div className="staff-header">
                    <div>
                      <div className="staff-name">{row.name}</div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span className="staff-role">{row.role || "Staff"}</span>
                        <span style={{ fontSize: '12px', color: 'var(--muted)' }}>ID: {row.staffId}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '12px', color: 'var(--muted)' }}>Balance</div>
                      <div className={row.balance < 0 ? 'balance-negative' : 'balance-positive'}>
                        ₹{row.balance.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="salary-details">
                    <div className="detail-item">
                      <div className="detail-label">Days Present</div>
                      <div className="detail-value">{row.presentDays}</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Days Absent</div>
                      <div className="detail-value">{row.absentDays}</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Per Day Rate</div>
                      <div className="detail-value">₹{row.perDayRate.toFixed(2)}</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Gross Pay</div>
                      <div className="detail-value">₹{row.grossPay.toFixed(2)}</div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div className="detail-item">
                      <div className="detail-label">Total Advance</div>
                      <div className="detail-value" style={{ color: '#ef4444' }}>₹{row.totalAdvance.toFixed(2)}</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Net Balance</div>
                      <div className="detail-value" style={{ color: row.balance < 0 ? '#ef4444' : '#16a34a' }}>
                        ₹{row.balance.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {row.advances && row.advances.length > 0 && (
                    <div className="advance-section">
                      <div className="advance-title">Advance History</div>
                      <div className="advance-list">
                        {row.advances.map((a) => (
                          <div key={a._id} className="advance-item">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <div className="advance-date">{new Date(a.date).toLocaleDateString()}</div>
                              <div className="advance-reason">{a.reason || "Advance payment"}</div>
                            </div>
                            <div className="advance-amount">₹{a.amount.toFixed(2)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
