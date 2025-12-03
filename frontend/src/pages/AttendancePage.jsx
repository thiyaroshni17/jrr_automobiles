import React, { useEffect, useState, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {AppContent} from "../context/context";
import assets from "../assets/assets";

export default function AttendancePage() {
  const { date } = useParams();
  const navigate = useNavigate();
  const { backendurl } = useContext(AppContent);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [staffList, setStaffList] = useState([]);
  const [advances, setAdvances] = useState({});

  useEffect(() => {
    loadAttendance();
  }, [date, backendurl]);

  const loadAttendance = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${backendurl}/attendance/${date}`);
      const allStaff = res.data.data || [];
      
      // Get today's date for comparison
      const today = new Date().toISOString().split('T')[0];
      
      // Filter staff based on their employment period
      const filteredStaff = allStaff.filter(staff => {
        const staffDate = new Date(date);
        const joiningDate = staff.joiningDate ? new Date(staff.joiningDate) : null;
        const leavingDate = staff.leavingDate ? new Date(staff.leavingDate) : null;
        
        // Staff must have a joining date
        if (!joiningDate) return false;
        
        // Check if the requested date falls within their employment period
        if (staffDate < joiningDate) {
          return false; // Staff hasn't joined yet
        }
        
        if (staff.status === 'active') {
          // For active staff, allow from joining date onwards (unless leaving date is in future)
          if (leavingDate && leavingDate > new Date(today)) {
            return false; // Leaving date is in future, staff should be inactive
          }
          return true;
        } else if (staff.status === 'inactive' || staff.status === 'terminated') {
          // For inactive/terminated staff, must have leaving date and date should be before or on leaving date
          if (!leavingDate) return false;
          return staffDate <= leavingDate;
        }
        
        return false;
      });
      
      // Fetch existing advances for this date
      const advancesRes = await axios.get(`${backendurl}/advance/${date}`);
      const existingAdvances = advancesRes.data.data || [];
      
      // Create advances map
      const advancesMap = {};
      existingAdvances.forEach(advance => {
        advancesMap[advance.staffId] = { amount: advance.amount };
      });
      
      setStaffList(filteredStaff);
      setAdvances(advancesMap);
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (staffId, status) => {
    setStaffList(prev => prev.map(s => 
      (s._id || s.staffId) === staffId ? { ...s, attendance: { ...s.attendance, status } } : s
    ));
  };

  const handleAdvanceChange = (staffId, amount) => {
    setAdvances(prev => ({
      ...prev,
      [staffId]: { amount: Number(amount) || 0 }
    }));
  };

  const saveAttendance = async () => {
    setSaving(true);
    try {
      await axios.post(`${backendurl}/attendance/${date}`, staffList.map(s => ({
        staffId: s._id || s.staffId,
        status: s.attendance?.status || "Absent"
      })));

      // Save advances
      for (const [staffId, advance] of Object.entries(advances)) {
        if (advance.amount > 0) {
          await axios.post(`${backendurl}/advance`, {
            staffId: staffId,
            date,
            amount: advance.amount
          });
        }
      }

      setErr("");
      alert("Attendance & Advances saved successfully!");
    } catch (e) {
      setErr(e?.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: "40px" }}>Loading...</div>;

  return (
    <div className="attendance-page" style={{
      "--bg": "#ffffff", "--panel": "#f6f7f9", "--text": "#0f172a",
      "--muted": "#475569", "--border": "#e5e7eb", "--brand": "#0ea5e9",
      "--btn": "#0ea5e9", "--btn-contrast": "#ffffff", "--danger": "#ef4444",
      "--shadow": "0 1px 2px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.1)"
    }}>
      <style>{`
        .attendance-page { min-height: 100vh; background: var(--bg); color: var(--text); padding: 16px 20px 32px; }
        .topbar { display: grid; grid-template-columns: 1fr auto; align-items: center; margin-bottom: 12px; gap: 12px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .logo { height: 44px; width: auto; object-fit: contain; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25)); }
        .company { font-size: 18px; font-weight: 800; }
        .subtitle { font-size: 12px; color: var(--muted); }
        .actions { display: flex; align-items: center; gap: 10px; }
        .btn, .btn-ghost { border: 1px solid transparent; border-radius: 10px; padding: 10px 14px; font-weight: 600; cursor: pointer; }
        .btn { background: var(--btn); color: var(--btn-contrast); }
        .btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
        .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 20px; box-shadow: var(--shadow); margin-bottom: 14px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid var(--border); padding: 12px 8px; text-align: left; }
        th { background: rgba(14,165,233,0.1); font-weight: 600; }
        select, input { height: 38px; border: 1px solid var(--border); border-radius: 8px; padding: 0 8px; }
        .status-badge { padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; color: white; border: none; }
        @media (max-width: 920px) { table { font-size: 14px; } th, td { padding: 8px 4px; } }
      `}</style>

      <div className="topbar">
        <div className="brand">
          <img src={assets.logo} alt="JRR Automobiles" className="logo" height="56" draggable="false" />
          <div>
            <div className="company">JRR Automobiles</div>
            <div className="subtitle">Attendance - {new Date(date).toLocaleDateString()}</div>
          </div>
        </div>
        <div className="actions">
          <button className="btn-ghost" onClick={() => navigate("/attendancehome")}>Back</button>
          <button className="btn" onClick={saveAttendance} disabled={saving}>
            {saving ? "Saving..." : "Save Attendance"}
          </button>
        </div>
      </div>

      {err && <div className="panel" style={{ color: "#ef4444" }}>{err}</div>}

      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>Staff ID</th>
              <th>Staff Name</th>
              <th>Role</th>
              <th>Attendance</th>
              <th>Advance Amount</th>
            </tr>
          </thead>
          <tbody>
            {staffList.map((staff) => (
              <tr key={staff._id || staff.staffId}>
                <td><strong>{staff.staffId}</strong></td>
                <td>{staff.name}</td>
                <td>{staff.role || "N/A"}</td>
                <td>
                  <select
                    value={staff.attendance?.status || "Absent"}
                    onChange={(e) => handleStatusChange(staff._id || staff.staffId, e.target.value)}
                  >
                    <option value="Present">Present</option>
                    <option value="Half Day">Half Day</option>
                    <option value="Absent">Absent</option>
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    
                    value={advances[staff._id || staff.staffId]?.amount || ""}
                    onChange={(e) => handleAdvanceChange(staff._id || staff.staffId, e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
