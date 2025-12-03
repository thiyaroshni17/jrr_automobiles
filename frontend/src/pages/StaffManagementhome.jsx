import React, { useEffect, useState, useContext, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { AppContent } from "../context/context";
import assets from "../assets/assets";

export default function StaffManagementHome() {
  const navigate = useNavigate();
  const { backendurl } = useContext(AppContent);

  // Separate search fields
  const [staffId, setStaffId] = useState("");
  const [name, setName] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  // Data
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const formatINR = (val) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(val || 0));

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      // GET {backendurl}/staff -> { success, data: [...] }
      const res = await axios.get(`${backendurl}/staff`, { withCredentials: true });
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
    const sFilter = String(staffId || "").trim().toLowerCase();
    const nFilter = String(name || "").trim().toLowerCase();
    const mFilter = String(mobileNo || "").trim();
    const rFilter = String(role || "").trim().toLowerCase();
    const stFilter = String(status || "").trim().toLowerCase();

    return (rows || []).filter((r) => {
      const sid = String(r?.staffId || "").toLowerCase();
      const n = String(r?.name || "").toLowerCase();
      const mob = String(r?.mobileNo || "");
      const ro = String(r?.role || "").toLowerCase();
      const st = String(r?.status || "").toLowerCase();

      const matchStaffId = sFilter ? sid.includes(sFilter) : true;
      const matchName = nFilter ? n.includes(nFilter) : true;
      const matchMobile = mFilter ? mob.includes(mFilter) : true;
      const matchRole = rFilter ? ro.includes(rFilter) : true;
      const matchStatus = stFilter ? st === stFilter : true;

      return matchStaffId && matchName && matchMobile && matchRole && matchStatus;
    });
  }, [rows, staffId, name, mobileNo, role, status]);

  const onClear = () => {
    setStaffId("");
    setName("");
    setMobileNo("");
    setRole("");
  };

  const onEdit = (staffId) => navigate(`/staff/${staffId}`);
  const onCreate = () => navigate("/staff/create");
  const onDashboard = () => navigate("/home");

  const onDelete = async (staffId) => {
    if (!window.confirm(`Are you sure you want to delete staff member ${staffId}? This action cannot be undone.`)) {
      return;
    }
    
    try {
      const res = await axios.delete(`${backendurl}/staff/${staffId}`, { withCredentials: true });
      if (res.data.success) {
        toast.success("Staff member deleted successfully");
        load(); // Refresh the list after deletion
      } else {
        toast.error(res.data.message || "Failed to delete staff member");
      }
    } catch (err) {
      console.error("Delete error:", err);
      toast.error(err?.response?.data?.message || "Failed to delete staff member");
    }
  };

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
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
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
        .table-wrap table { width: 100%; border-collapse: separate !important; border-spacing: 0 !important; table-layout: fixed; background: transparent; }
        .table-wrap thead th { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; background: #f8fafc; }
        .table-wrap tbody td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; }
        .table-wrap th, .table-wrap td { text-align: left; word-wrap: break-word; overflow-wrap: anywhere; border-right: none !important; border-left: none !important; }
        
        .table-wrap table th:nth-child(1), .table-wrap table td:nth-child(1) { width: 120px; }
        .table-wrap table th:nth-child(2), .table-wrap table td:nth-child(2) { width: 160px; }
        .table-wrap table th:nth-child(3), .table-wrap table td:nth-child(3) { width: 140px; }
        .table-wrap table th:nth-child(4), .table-wrap table td:nth-child(4) { width: 120px; }
        .table-wrap table th:nth-child(5), .table-wrap table td:nth-child(5) { width: 100px; white-space: nowrap; }
        .table-wrap table th:nth-child(6), .table-wrap table td:nth-child(6) { width: 140px; white-space: nowrap; }
        .table-wrap table th:nth-child(7), .table-wrap table td:nth-child(7) { width: 120px; white-space: nowrap; }
        
        thead th { background: #f8fafc; font-weight: 700; }
        tr.clickable { cursor: pointer; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; border: 1px solid #e5e7eb; }
        .badge-green { background: #22c55e; color: #052e16; }
        .badge-amber { background: #f97316; color: #222b33; }
        .badge-red { background: #ef4444; color: #fef7f7; }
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
            <div className="subtitle">Staff Management</div>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-outline" onClick={onDashboard}>← Dashboard</button>
          <button className="btn" onClick={onCreate}>+ Add New Staff</button>
        </div>
      </div>

      {/* Row 2: Separate search fields + Clear/Refresh */}
      <div className="header-row-2" style={{paddingBottom: "20px"}}>
        <div className="filters">
          <input
            className="input"
            placeholder="Search Staff ID"
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
          />
          <input
            className="input"
            placeholder="Search Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="input"
            placeholder="Search Mobile"
            value={mobileNo}
            onChange={(e) => setMobileNo(e.target.value)}
          />
          <input
            className="input"
            placeholder="Search Role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
          <select
            className="input"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="terminated">Terminated</option>
          </select>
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
              <th>Staff ID</th>
              <th>Name</th>
              <th>Mobile No</th>
              <th>Role</th>
              <th>Status</th>
              <th>Salary/Wages</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} className="empty">Loading staff…</td></tr>
            )}
            {!loading && err && (
              <tr><td colSpan={7} className="empty">Error: {err}</td></tr>
            )}
            {!loading && !err && filtered.length === 0 && (
              <tr><td colSpan={7} className="empty">No staff found</td></tr>
            )}
            {!loading && !err && filtered.map((r) => {
              const status = String(r?.status || "active").toLowerCase();
              const statusClass =
                status === "active" ? "badge badge-green" :
                status === "inactive" ? "badge badge-amber" :
                status === "terminated" ? "badge badge-red" : "badge badge-gray";
              const payment = r?.salary ? formatINR(r.salary) : 
                           r?.dayWages ? `${r.dayWages}/day` : "-";
              return (
                <tr key={r._id || r.staffId}>
                  <td>{r?.staffId || "-"}</td>
                  <td>{r?.name || "-"}</td>
                  <td>{r?.mobileNo || "-"}</td>
                  <td>{r?.role || "N/A"}</td>
                  <td><span className={statusClass}>{status.toUpperCase()}</span></td>
                  <td>{payment}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button 
                        className="btn" 
                        style={{ padding: '2px 8px', fontSize: '12px', height: '28px' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(r.staffId);
                        }}
                      >
                        Edit
                      </button>
                      <button 
                        className="btn" 
                        style={{ padding: '2px 8px', fontSize: '12px', height: '28px', background: '#ef4444', color: '#fff', borderColor: '#ef4444' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(r.staffId);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
