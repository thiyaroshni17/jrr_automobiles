import React, { useEffect, useState, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {AppContent} from "../context/context";
import assets from "../assets/assets";

const initialForm = {
  name: "",
  mobileNo: "",
  email: "",
  address: "",
  gender: "male",
  age: "",
  joiningDate: "",
  leavingDate: "",
  role: "",
  workingShift: "full time",
  salary: "",
  dayWages: "",
  status: "active",
};

export default function StaffManagementPage() {
  const { staffId } = useParams();
  const isEdit = !!staffId && staffId !== 'create';
  const navigate = useNavigate();
  const { backendurl } = useContext(AppContent);
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [formSubmitted, setFormSubmitted] = useState(false);
  const API = backendurl;

  // Load existing staff for edit
  useEffect(() => {
    const load = async () => {
      if (isEdit && staffId) {
        console.log("🔍 Attempting to load staff with ID:", staffId);
        setLoading(true);
        setErr("");
        try {
          // Fetch specific staff by staffId
          const res = await axios.get(`${API}/staff/${staffId}`);
          console.log("✅ Staff data received:", res.data);
          const staff = res.data;
          
          setForm({
            name: staff.name || "",
            mobileNo: staff.mobileNo || "",
            email: staff.email || "",
            address: staff.address || "",
            gender: staff.gender || "male",
            age: staff.age || "",
            joiningDate: staff.joiningDate ? new Date(staff.joiningDate).toISOString().substring(0, 10) : "",
            leavingDate: staff.leavingDate ? new Date(staff.leavingDate).toISOString().substring(0, 10) : "",
            role: staff.role || "",
            workingShift: staff.workingShift || "full time",
            salary: staff.salary || "",
            dayWages: staff.dayWages || "",
            status: staff.status || "active",
          });
        } catch (e) {
          console.error("❌ Failed to load staff:", e);
          console.error("❌ Response:", e?.response?.data);
          setErr(e?.response?.data?.message || e?.message || "Failed to load staff data");
        } finally {
          setLoading(false);
        }
      } else if (!isEdit) {
        // Reset form for new staff
        console.log("📝 Creating new staff form");
        setForm(initialForm);
      }
    };
    load();
  }, [staffId, isEdit, backendurl, API]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Mark field as touched
    setTouched((prev) => ({ ...prev, [name]: true }));
    
    // Handle status change and automatic leaving date
    if (name === 'status') {
      setForm((prev) => {
        const newForm = { ...prev, [name]: value };
        
        // Auto-fill leaving date for inactive/terminated status
        if (value === 'inactive' || value === 'terminated') {
          const today = new Date().toISOString().substring(0, 10);
          newForm.leavingDate = newForm.leavingDate || today;
        } else if (value === 'active') {
          // Clear leaving date when switching to active
          newForm.leavingDate = "";
        }
        
        return newForm;
      });
    } else {
      // Handle mutual exclusivity between salary and wages
      if (name === 'salary' && value) {
        setForm((prev) => ({ ...prev, [name]: value, dayWages: "" }));
      } else if (name === 'dayWages' && value) {
        setForm((prev) => ({ ...prev, [name]: value, salary: "" }));
      } else {
        setForm((prev) => ({ ...prev, [name]: value }));
      }
    }
    
    setErr("");
    setMsg("");
  };

  const validate = () => {
    const issues = {};
    if (!form.name.trim()) issues.name = true;
    if (!form.mobileNo.trim()) issues.mobileNo = true;
    if (!form.role.trim()) issues.role = true;
    if (!form.joiningDate) issues.joiningDate = true;
    if (!form.salary && !form.dayWages) issues.payment = true;

    if (Object.keys(issues).length > 0) {
      const requiredFields = [];
      if (issues.name) requiredFields.push("Name");
      if (issues.mobileNo) requiredFields.push("Mobile No");
      if (issues.role) requiredFields.push("Role");
      if (issues.joiningDate) requiredFields.push("Joining Date");
      if (issues.payment) requiredFields.push("Salary or Wages");
      
      setErr(`${requiredFields.join(", ")} are required fields.`);
      return false;
    }
    return true;
  };

  const toPayload = () => ({
    ...form,
    age: form.age ? Number(form.age) : undefined,
    salary: form.salary ? Number(form.salary) : undefined,
    dayWages: form.dayWages ? Number(form.dayWages) : undefined,
  });

  const onSave = async () => {
    setFormSubmitted(true);
    setSaving(true);
    setErr("");
    setMsg("");
    try {
      if (!validate()) return;

      const payload = toPayload();
      
      if (isEdit) {
        // Update existing staff
        await axios.put(`${API}/staff/${staffId}`, payload);
        setMsg("Staff updated successfully");
      } else {
        // Create new staff
        await axios.post(`${API}/staff`, payload);
        setMsg("Staff added successfully");
      }
    } catch (e) {
      console.error("❌ Save error:", e);
      console.error("❌ Response:", e?.response?.data);
      setErr(e?.response?.data?.message || e?.message || (isEdit ? "Update failed" : "Create failed"));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete staff member ${form.name}? This action cannot be undone.`)) {
      return;
    }
    
    setDeleting(true);
    setErr("");
    setMsg("");
    try {
      const res = await axios.delete(`${API}/staff/${staffId}`);
      if (res.data.success) {
        setMsg("Staff member deleted successfully");
        setTimeout(() => {
          navigate("/staff");
        }, 2000);
      } else {
        setErr(res.data.message || "Failed to delete staff member");
      }
    } catch (e) {
      console.error("❌ Delete error:", e);
      console.error("❌ Response:", e?.response?.data);
      setErr(e?.response?.data?.message || e?.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const onCancel = () => {
    navigate("/staffhome");
  };

  const invalidStyle = (field) => { 
    let hasError = false;
    
    if (touched[field] || formSubmitted) {
      if (field === "name") hasError = !form.name.trim();
      else if (field === "mobileNo") hasError = !form.mobileNo.trim();
      else if (field === "role") hasError = !form.role.trim();
      else if (field === "joiningDate") hasError = !form.joiningDate;
      else if (field === "payment") hasError = !form.salary && !form.dayWages;
    }
    
    return { borderColor: hasError ? "#ef4444" : undefined };
  };

  return (
    <div className="staff-page" style={{
      "--bg": "#ffffff",
      "--panel": "#f6f7f9",
      "--text": "#0f172a",
      "--muted": "#475569",
      "--border": "#e5e7eb",
      "--brand": "#0ea5e9",
      "--btn": "#0ea5e9",
      "--btn-contrast": "#ffffff",
      "--danger": "#ef4444",
      "--shadow": "0 1px 2px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.1)"
    }}>
      <style>{`
        .staff-page { min-height: 100vh; background: var(--bg); color: var(--text); padding: 16px 20px 32px; }
        .header-section { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .topbar { display: grid; grid-template-columns: 1fr auto; align-items: center; margin-bottom: 12px; gap: 12px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .logo { display: block; height: 44px; width: auto; object-fit: contain; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25)); user-select: none; }
        .company { font-size: 18px; font-weight: 800; }
        .subtitle { font-size: 12px; color: var(--muted); }
        .status-section { display: flex; align-items: center; gap: 20px; margin-bottom: 20px; padding: 16px; background: var(--panel); border-radius: 12px; border: 1px solid var(--border); }
        .status-indicator { display: flex; align-items: center; }
        .status-badge { padding: 8px 16px; border-radius: 20px; font-size: 14px; font-weight: 700; text-transform: uppercase; }
        .status-active { background: #dcfce7; color: #166534; }
        .status-inactive { background: #fef3c7; color: #92400e; }
        .status-terminated { background: #fee2e2; color: #991b1b; }
        .status-input { display: flex; flex-direction: column; gap: 6px; }
        .status-label { font-size: 12px; color: var(--muted); font-weight: 600; }
        .status-select { height: 40px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); padding: 0 12px; outline: none; }
        .actions { display: flex; align-items: center; gap: 10px; }
        .btn, .btn-ghost, .btn-danger { border: 1px solid transparent; border-radius: 10px; padding: 10px 14px; font-weight: 600; cursor: pointer; transition: 0.15s ease; }
        .btn { background: var(--btn); color: var(--btn-contrast); }
        .btn:hover { filter: brightness(0.95); }
        .btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
        .btn-ghost:hover { background: rgba(148,163,184,0.12); }
        .btn-danger { background: var(--danger); color: #fff; }
        .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; box-shadow: var(--shadow); margin-bottom: 14px; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .row { display: flex; flex-direction: column; gap: 6px; }
        .row label { font-size: 12px; color: var(--muted); }
        .row input, .row select, .row textarea { height: 40px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg); color: var(--text); padding: 0 12px; outline: none; }
        .disabled-input { background: #f3f4f6; color: #9ca3af; cursor: not-allowed; border-color: #d1d5db; }
        .disabled-input::placeholder { color: #9ca3af; }
        @media (max-width: 920px) { .grid-2 { grid-template-columns: 1fr; } }
      `}</style>

      <div className="header-section">
        <div className="brand">
          <img src={assets.logo} alt="JRR Automobiles" className="logo" height="56" draggable="false" />
          <div>
            <div className="company">JRR Automobiles</div>
            <div className="subtitle">{isEdit ? `Staff Management - Edit` : "Staff Management - Add"}</div>
          </div>
        </div>
        <div className="actions">
          <button className="btn-ghost" onClick={onCancel}>Back</button>
          {isEdit && (
            <button className="btn-danger" onClick={onDelete} disabled={deleting || loading}>
              {deleting ? "Deleting..." : "Delete"}
            </button>
          )}
          <button className="btn" onClick={onSave} disabled={saving || loading}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
      
      <div className="status-section">
        <div className="status-indicator">
          <span className={`status-badge status-${form.status}`}>{form.status.toUpperCase()}</span>
        </div>
        <div className="status-input">
          <label className="status-label">Staff Status</label>
          <select 
            name="status" 
            value={form.status} 
            onChange={handleChange}
            className="status-select"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>
      </div>

      {err && <div className="panel" style={{ color: "#ef4444" }}>{err}</div>}
      {msg && <div className="panel" style={{ color: "#16a34a" }}>{msg}</div>}

      <div className="panel">
        <div className="grid-2">
          <div className="row">
            <label>Name *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              style={invalidStyle("name")}
              required
            />
          </div>

          <div className="row">
            <label>Mobile No *</label>
            <input
              name="mobileNo"
              value={form.mobileNo}
              onChange={handleChange}
              style={invalidStyle("mobileNo")}
              required
            />
          </div>

          <div className="row">
            <label>Email *</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              style={invalidStyle("email")}
              required
            />
          </div>

          <div className="row">
            <label>Address</label>
            <input
              name="address"
              value={form.address}
              onChange={handleChange}
            />
          </div>

          <div className="row">
            <label>Gender</label>
            <select name="gender" value={form.gender} onChange={handleChange}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <div className="row">
            <label>Age</label>
            <input
              name="age"
              type="number"
              min="18"
              max="100"
              value={form.age}
              onChange={handleChange}
            />
          </div>

          <div className="row">
            <label>Joining Date *</label>
            <input
              name="joiningDate"
              type="date"
              value={form.joiningDate}
              onChange={handleChange}
              style={invalidStyle("joiningDate")}
              required
            />
          </div>

          <div className="row">
            <label>Role *</label>
            <input
              name="role"
              value={form.role}
              onChange={handleChange}
              style={invalidStyle("role")}
              required
            />
          </div>

          <div className="row">
            <label>Working Shift</label>
            <select name="workingShift" value={form.workingShift} onChange={handleChange}>
              <option value="full time">Full Time</option>
              <option value="part time">Part Time</option>
              <option value="contract">Contract</option>
            </select>
          </div>

          <div className="row">
            <label>Salary (Monthly) *</label>
            <input
              name="salary"
              type="number"
              min="0"
              step="1000"
              value={form.salary}
              onChange={handleChange}
              disabled={form.dayWages ? true : false}
              placeholder={form.dayWages ? "Enter wages instead" : "Monthly salary in INR"}
              className={form.dayWages ? "disabled-input" : ""}
              style={invalidStyle("payment")}
            />
          </div>

          <div className="row">
            <label>Day Wages *</label>
            <input
              name="dayWages"
              type="number"
              min="0"
              step="100"
              value={form.dayWages}
              onChange={handleChange}
              disabled={form.salary ? true : false}
              placeholder={form.salary ? "Enter salary instead" : "Daily wages in INR"}
              className={form.salary ? "disabled-input" : ""}
              style={invalidStyle("payment")}
            />
          </div>

          <div className="row">
            <label>Leaving Date</label>
            <input
              name="leavingDate"
              type="date"
              value={form.leavingDate}
              onChange={handleChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
