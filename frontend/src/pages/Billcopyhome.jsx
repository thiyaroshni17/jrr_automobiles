import React, { useEffect, useMemo, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { AppContent } from "../context/context";
import assets from "../assets/assets";

export default function BillcopyHome() {
  const navigate = useNavigate();
  const { backendurl } = useContext(AppContent);
  const API = backendurl || import.meta.env.VITE_BACKEND_URL || "http://localhost:3000/jrr";

  // Separate search fields (same as jobcardhome + billcopy no)
  const [date, setDate] = useState("");      // YYYY-MM-DD from input[type="date"]
  const [regNo, setRegNo] = useState("");
  const [mobile, setMobile] = useState("");
  const [jobNo, setJobNo] = useState("");
  const [billNo, setBillNo] = useState("");

  // Data
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Helpers
  // Normalize a date-like string to YYYY-MM-DD.
  // Accepts DD-MM-YYYY, YYYY-MM-DD, or other parseable date strings.
  const dmyToYmd = (d) => {
    if (!d && d !== 0) return "";
    const s = String(d).trim();
    if (!s) return "";
    // Already in YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    // DD-MM-YYYY -> convert
    const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s);
    if (m) {
      const [, dd, mm, yyyy] = m;
      return `${yyyy}-${mm}-${dd}`;
    }
    // Try Date parse fallback
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, "0");
      const dd = String(dt.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }
    return "";
  };

  // Format various date inputs to DD-MM-YYYY for display in table
  const toDmyDisplay = (d) => {
    if (d === undefined || d === null || d === "") return "-";
    const s = String(d).trim();
    if (!s) return "-";
    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [yyyy, mm, dd] = s.split("-");
      return `${dd}-${mm}-${yyyy}`;
    }
    // already DD-MM-YYYY
    if (/^\d{2}-\d{2}-\d{4}$/.test(s)) return s;
    // try Date parse
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      const dd = String(dt.getDate()).padStart(2, "0");
      const mm = String(dt.getMonth() + 1).padStart(2, "0");
      const yyyy = dt.getFullYear();
      return `${dd}-${mm}-${yyyy}`;
    }
    return s;
  };

  const formatINR = (val) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(val || 0));

  const sumTotal = (r) => {
    // Prefer server-provided grandtotal or total, otherwise sum the `jobs` array
    const grand = Number(r?.grandtotal ?? r?.total ?? NaN);
    if (!Number.isNaN(grand)) return grand;
    const jobs = Array.isArray(r?.jobs) ? r.jobs : [];
    return jobs.reduce((acc, it) => {
      const qty = Number(typeof it?.quantity === "number" ? it.quantity : (it?.quantity ?? 1));
      const amt = Number(it?.amount || 0);
      const row = Number(it?.rowtotal ?? qty * amt);
      return acc + Math.max(0, row);
    }, 0);
  };

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      // GET {backendurl}/billcopy/list -> { success, data: [...] }
      const res = await axios.get(`${API}/billcopy/list`, { withCredentials: true });
      const arr = Array.isArray(res?.data?.data) ? res.data.data : Array.isArray(res?.data) ? res.data : [];
      setRows(arr);
    } catch (e) {
      setErr(e?.response?.data?.message || e?.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply separate filters
  const filtered = useMemo(() => {
    const dFilter = String(date || "").trim();             // YYYY-MM-DD
    const rFilter = String(regNo || "").trim().toLowerCase();
    const mFilter = String(mobile || "").trim();
    const jFilter = String(jobNo || "").trim().toLowerCase();
    const bFilter = String(billNo || "").trim().toLowerCase();

    return (rows || []).filter((r) => {
      // Date equals (convert stored DD-MM-YYYY to YYYY-MM-DD)
      const matchDate = dFilter ? dmyToYmd(r?.date) === dFilter : true;

      const reg = String(r?.regno || r?.RegNo || "").toLowerCase();
      const jc = String(r?.jobcardno || r?.jobcardNo || "").toLowerCase();
      const mob = String(r?.mobileno || r?.mobile || "");
      const bill = String(r?.billcopyno || r?.billcopyNo || r?.billNo || "").toLowerCase();

      const matchReg = rFilter ? reg.includes(rFilter) : true;
      const matchMob = mFilter ? mob.includes(mFilter) : true;
      const matchJob = jFilter ? jc.includes(jFilter) : true;
      const matchBill = bFilter ? bill.includes(bFilter) : true;

      return matchDate && matchReg && matchMob && matchJob && matchBill;
    });
  }, [rows, date, regNo, mobile, jobNo, billNo]);

  const onClear = () => {
    setDate("");
    setRegNo("");
    setMobile("");
    setJobNo("");
    setBillNo("");
  };

  const onEdit = (id) => navigate(`/billcopy/${id}`);
  const onCreate = () => navigate("/billcopy/create");
  const onDashboard = () => navigate("/home");

  return (
    <div className="jobcardhome-page" style={{ padding: 16 }}>
      <style>{`
        .header-row-1 {
          display: grid;
          grid-template-columns: 1fr auto;
          align-items: center;
          gap: 16px;
          margin-bottom: 12px;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .logo {
          display: block;
  height: 44px;
  width: auto;
  object-fit: contain;
  filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25));
  user-select: none;
        }
        .company { font-size: 18px; font-weight: 800; color: #0f172a; }
        .subtitle { font-size: 12px; color: #64748b; }
        .actions {
          display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
        }
        .btn {
          height: 40px; padding: 0 14px; border-radius: 10px; font-weight: 600;
          border: 1px solid #e5e7eb; background: #0ea5e9; color: #fff; cursor: pointer;
        }
        .btn-outline { background: transparent; color: #0f172a; }

        .header-row-2 {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 12px;
          align-items: center;
          margin-bottom: 14px;
        }
        .filters {
          display: grid;
          grid-template-columns: repeat(5, minmax(160px, 1fr));
          gap: 10px;
        }
        .input {
          height: 40px; padding: 0 12px;
          border: 1px solid #e5e7eb; border-radius: 10px; outline: none;
          background: #fff; color: #0f172a;
        }
          .table-wrap { overflow: auto; border: 1px solid #e5e7eb; border-radius: 12px; background: #fff; box-shadow: 0 1px 2px rgba(2,6,23,0.04); padding: 6px; min-height: 64px; }
          /* Make table rules specific to this component and enforce them with !important so
            other global/component styles cannot reintroduce vertical borders when navigating */
          .table-wrap table { width: 100%; border-collapse: separate !important; border-spacing: 0 !important; table-layout: fixed; background: transparent; }
          /* Keep only horizontal row separators; remove any vertical borders that may be applied elsewhere */
          .table-wrap thead th { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; background: #f8fafc; }
          .table-wrap tbody td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; }
          .table-wrap th, .table-wrap td { text-align: left; word-wrap: break-word; overflow-wrap: anywhere; border-right: none !important; border-left: none !important; }
          /* Fixed column widths to avoid layout shifts when navigating away/returning */
        .table-wrap table th:nth-child(1), .table-wrap table td:nth-child(1) { width: 140px; }
        .table-wrap table th:nth-child(2), .table-wrap table td:nth-child(2) { width: 120px; white-space: nowrap; }
        .table-wrap table th:nth-child(3), .table-wrap table td:nth-child(3) { width: 160px; }
        .table-wrap table th:nth-child(4), .table-wrap table td:nth-child(4) { width: 130px; }
        .table-wrap table th:nth-child(5), .table-wrap table td:nth-child(5) { width: 120px; white-space: nowrap; }
        .table-wrap table th:nth-child(6), .table-wrap table td:nth-child(6) { width: 120px; }
        .table-wrap table th:nth-child(7), .table-wrap table td:nth-child(7) { width: 110px; white-space: nowrap; }
        .table-wrap table th:nth-child(8), .table-wrap table td:nth-child(8) { width: 120px; white-space: nowrap; }
        .table-wrap table th:nth-child(9), .table-wrap table td:nth-child(9) { width: 120px; white-space: nowrap; }
        thead th { background: #f8fafc; font-weight: 700; }
        tr.clickable { cursor: pointer; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; border: 1px solid #e5e7eb; }
        .badge-amber { background: #fbbf24; color: #1f2937; }
        .badge-green { background: #22c55e; color: #052e16; }
        .badge-gray  { background: #cbd5e1; color: #0f172a; }
        .empty { padding: 16px; color: #64748b; }

        @media (max-width: 920px) {
          .filters { grid-template-columns: repeat(2, minmax(160px, 1fr)); }
        }
        @media (max-width: 520px) {
          .header-row-2 { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Row 1: Logo + Company (left) / Buttons (right) */}
      <div className="header-row-1" style={{ paddingBottom:"20px",paddingTop:"10px" }}>
        <div className="brand">
          <img
    src={assets.logo}
    alt="JRR Automobiles"
    className="logo"
    height="56"
    width="auto"
    draggable="false"
  />
          <div >
            <div className="company">JRR Automobiles</div>
            <div className="subtitle">Bill Copies</div>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-outline" onClick={onDashboard}>← Dashboard</button>
          <button className="btn" onClick={onCreate}>+ New Bill Copy</button>
        </div>
      </div>

      {/* Row 2: Separate search fields + Clear/Refresh */}
      <div className="header-row-2" style={{paddingBottom: "20px"}}>
        <div className="filters">
          <input
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            title="Search by Date"
          />
          <input
            className="input"
            placeholder="Search Reg No"
            value={regNo}
            onChange={(e) => setRegNo(e.target.value)}
          />
          <input
            className="input"
            placeholder="Search Mobile"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
          />
          <input
            className="input"
            placeholder="Search Job Card No"
            value={jobNo}
            onChange={(e) => setJobNo(e.target.value)}
          />
          <input
            className="input"
            placeholder="Search Bill Copy No"
            value={billNo}
            onChange={(e) => setBillNo(e.target.value)}
          />
        </div>
        <div className="actions">
          <button className="btn btn-outline" onClick={onClear}>Clear</button>
          <button className="btn btn-outline" onClick={load}>Refresh</button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Bill Copy No</th>
              <th>Date</th>
              <th>Customer Name</th>
              <th>Job Card No</th>
              <th>Mobile No</th>
              <th>Vehicle Model</th>
              <th>Reg No</th>
              <th>Amount</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={9} className="empty">Loading bill copies…</td></tr>
            )}
            {!loading && err && (
              <tr><td colSpan={9} className="empty">Error: {err}</td></tr>
            )}
            {!loading && !err && filtered.length === 0 && (
              <tr><td colSpan={9} className="empty">No bill copies found</td></tr>
            )}
            {!loading && !err && filtered.map((r) => {
              const id = String(r?._id || "");
              const total = sumTotal(r);
              const balRaw = r?.balance ?? (Number(total || 0) - Number(r?.advancepaid ?? r?.advancePaid ?? 0));
              const bal = Number(balRaw ?? 0);
              return (
                <tr key={id} className="clickable" onClick={() => onEdit(id)}>
                  <td>{r?.billcopyno || r?.billcopyNo || r?.billNo || "-"}</td>
                  <td>{toDmyDisplay(r?.date)}</td>
                  <td>{r?.customername || r?.name || r?.customerName || "-"}</td>
                  <td>{r?.jobcardno || r?.jobcardNo || "-"}</td>
                  <td>{r?.mobileno || r?.mobile || "-"}</td>
                  <td>{r?.vehiclemodel || r?.vehicleModel || "-"}</td>
                  <td>{r?.regno || r?.RegNo || "-"}</td>
                  <td>{formatINR(total)}</td>
                  <td>{formatINR(bal)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
