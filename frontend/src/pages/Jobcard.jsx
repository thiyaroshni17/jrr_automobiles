import React, { useEffect, useMemo, useState, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { AppContent } from "../context/context";
import assets from "../assets/assets";
import html2canvas from "html2canvas";

// Row factory for jobs
const emptyJob = () => ({ description: "", quantity: 1, amount: "", done: false });

// YYYY-MM-DD -> DD-MM-YYYY
const toDMY = (ymd) => {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "";
  const [y, m, d] = ymd.split("-");
  return `${d}-${m}-${y}`;
};

// any date-like or DD-MM-YYYY -> YYYY-MM-DD
const toInputYMD = (dateLike) => {
  if (!dateLike) return "";
  // Handle DD-MM-YYYY
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateLike)) {
    const [dd, mm, yyyy] = dateLike.split("-");
    return `${yyyy}-${mm}-${dd}`;
  }
  const d = new Date(dateLike);
  if (Number.isNaN(d.getTime())) return "";
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
};
const isYMD = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

// Ensure jsPDF + AutoTable are loaded (used by PDF actions)
const ensureJsPdf = async () => {
  if (window.jspdf && window.jspdf.jsPDF && window.jspdfAutoTable) return window.jspdf;
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js";
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js";
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  return window.jspdf;
};

// Small helper to ensure rows have sequential sno values
const renumber = (rows = []) => (Array.isArray(rows) ? rows.map((r, i) => ({ ...r, sno: i + 1 })) : []);

// Build PDF (no work-done/status)
// logoDataUrl: optional data URL (base64) for the company logo
// Replace your existing buildJobcardPdf function with this improved version:

const buildJobcardPdf = (doc, form, totals, financials, logoDataUrl) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  let y = margin;

  // Company Details
  const companyName = "JRR Automobiles";
  const companyAddress = "37, Balaji Nagar 3rd St, Sri Krishna Nagar, Chennai, Tamil Nadu 600095";
  const companyMobile = "91 9600198483";
  const companyEmail = "jrrcarsshine@gmail.com";
  const companyGSTIN = "33AAACR5055K1Z0";

  // Form Data
  const dmy = toDMY(form.date);
  const deliveryDmy = toDMY(form.deliveryDate) || "N/A";
  const jobno = String(form.jobcardNo || "");
  const name = String(form.name || "");
  const fuel = String(form.fuelType || "");
  const km = form.kilometer || 0;
  const regno = String(form.regno || "");
  const address = String(form.address || "");
  const email = String(form.email || "");
  const model = String(form.vehicleModel || "");
  const brand = String(form.brand || "");
  const mobile = String(form.mobileno || "");
  const jobs = Array.isArray(form.jobs) ? form.jobs : [];

  // =================== HEADER ===================
  // Logo
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, "PNG", margin, y, 18, 18);
    } catch (e) {}
  }

  // Company Info Header
  const headerX = margin + 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(companyName, headerX, y + 3);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(companyAddress, headerX, y + 9);
  doc.text(`Mobile: ${companyMobile} | Email: ${companyEmail}`, headerX, y + 13);
  doc.text(`GSTIN: ${companyGSTIN}`, headerX, y + 17);

  // Title
  y = margin + 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("JOB CARD INVOICE", pageWidth / 2, y, { align: "center" });

  // Divider line
  y += 6;
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);

  // =================== DETAILS SECTION ===================
  y += 8;
  const detailsY = y;
  
  // CUSTOMER DETAILS (Left Column)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("CUSTOMER DETAILS", margin, y);
  
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  
  doc.text(`Customer Name: ${name}`, margin, y); y += 4.5;
  doc.text(`Mobile: ${mobile}`, margin, y); y += 4.5;
  doc.text(`Email: ${email}`, margin, y); y += 4.5;
  doc.text(`Reg No: ${regno}`, margin, y); y += 4.5;
  
  // Address (wrap text)
  const addressText = doc.splitTextToSize(`Address: ${address}`, 65);
  doc.text(addressText, margin, y);
  
  const customerDetailsEndY = y + (addressText.length * 4);
  
  // JOB DETAILS (Right Column) - FULL WIDTH FROM CENTER
  const rightColX = pageWidth / 2 + 5;
  y = detailsY;
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("JOB DETAILS", rightColX, y);
  
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  
  doc.text(`Job Card No: ${jobno}`, rightColX, y); y += 4.5;
  doc.text(`Date: ${dmy}`, rightColX, y); y += 4.5;
  doc.text(`Delivery Date: ${deliveryDmy}`, rightColX, y); y += 4.5;
  doc.text(`Vehicle Model: ${model}`, rightColX, y); y += 4.5;
  doc.text(`Brand: ${brand}`, rightColX, y); y += 4.5;
  doc.text(`Fuel Type: ${fuel}`, rightColX, y); y += 4.5;
  doc.text(`Kilometers: ${km}`, rightColX, y);
  
  y = customerDetailsEndY + 8;

  // =================== JOBS TABLE ===================
  if (jobs.length > 0 && typeof doc.autoTable === "function") {
    const tableData = jobs.map((s, i) => {
      const amt = Number(s.amount) || 0;
      const qty = Number(s.quantity) ?? 1;
      const rowTotal = amt * qty;
      return [
        String(s.sno ?? i + 1),
        String(s.description || ""),
        `${Number(amt).toLocaleString('en-IN')}`,
        String(qty),
        `${Number(rowTotal).toLocaleString('en-IN')}`
      ];
    });

    // compute available width and distribute columns for a neat layout
    const pageW = (doc.internal.pageSize.getWidth && doc.internal.pageSize.getWidth()) || doc.internal.pageSize.width || 595;
    const availWidth = pageW - margin * 2;
    const col0 = 30; // sno
    const col4 = 90; // row total (right aligned)
    const col2 = 80; // amount
    const col3 = 40; // qty
    const col1 = Math.max(120, availWidth - (col0 + col2 + col3 + col4 + 20));

    doc.autoTable({
      startY: y,
      head: [["S.No", "Description", "Amount (₹)", "Qty", "Row Total (₹)"]],
      body: tableData,
      theme: "striped",
      margin: { left: margin, right: margin },
      styles: { font: "helvetica", fontSize: 10, cellPadding: 6 },
      bodyStyles: { valign: "middle" },
      columnStyles: {
        0: { cellWidth: col0, halign: "center" },
        1: { cellWidth: col1, halign: "left" },
        2: { cellWidth: col2, halign: "right" },
        3: { cellWidth: col3, halign: "center" },
        4: { cellWidth: col4, halign: "right" }
      },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 248, 255] }
    });

    y = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY + 12 : y + 80;
  }

  // =================== SUMMARY SECTION ===================
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Summary values on the right
  const summaryX = pageWidth - margin - 70;
  const summaryValueX = pageWidth - margin - 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  
  doc.text("Jobs Total:", summaryX, y);
  doc.text(`₹${Number(totals.jobs || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Grand Total:", summaryX, y);
  doc.text(`₹${Number(totals.grand || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Advance Paid:", summaryX, y);
  doc.text(`₹${Number(financials.advance || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(37, 99, 235);
  doc.text("Balance:", summaryX, y);
  doc.text(`₹${Number(financials.balance || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  doc.setTextColor(0, 0, 0);

  // =================== SIGNATURE SECTION ===================
  y += 15;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  const lineY = y;
  const lineLength = 40;

  // Left signature
  doc.setDrawColor(80, 80, 80);
  doc.setLineWidth(0.3);
  doc.line(margin, lineY, margin + lineLength, lineY);
  doc.text("Authorized Signature", margin, lineY + 4);

  // Right signature
  const rightSigX = pageWidth - margin - lineLength;
  doc.line(rightSigX, lineY, rightSigX + lineLength, lineY);
  doc.text("Customer Signature", rightSigX, lineY + 4);

  // Footer
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  doc.text(
    `Generated: ${new Date().toLocaleString("en-IN")} | JRR Automobiles`,
    pageWidth / 2,
    pageHeight - 5,
    { align: "center" }
  );
};



export default function Jobcard() {
  const { id } = useParams();
  const isCreate = !id;
  const navigate = useNavigate();
  const { backendurl } = useContext(AppContent);

  // Use absolute backend base including /jrr so calls don’t hit :3000 and 404
  const API = backendurl || import.meta.env.VITE_BACKEND_URL || "http://localhost:3000/jrr"; // keep /jrr here to match your server mount

  const [theme, setTheme] = useState("light");
  useEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const [form, setForm] = useState({
    jobcardNo: "",
    jobStatus: "pending",
    date: toInputYMD(new Date()),
    deliveryDate: "",
    name: "",
    mobileno: "",
    regno: "",
    address: "",
    email: "",
    vehicleModel: "",
    brand: "",
    fuelType: "",
    kilometer: "",
    complaint: "",
    jobs: renumber([emptyJob()]),
    advancePaid: 0
  });

  const totals = useMemo(() => {
    const sumRows = (rows = []) => rows.reduce((sum, r) => sum + Math.max(0, Number(r.amount || 0) * Number(r.quantity ?? 1)), 0);
    const jobsTotal = sumRows(form.jobs);
    return { jobs: jobsTotal, grand: jobsTotal };
  }, [form.jobs]);

  const financials = useMemo(() => {
    const advance = Number(form.advancePaid || 0);
    const balance = Math.max(0, Number(totals.grand || 0) - advance);
    return { advance, balance };
  }, [form.advancePaid, totals]);

  const autoStatus = useMemo(() => {
    const allDone = (form.jobs || []).every((j) => !!j.done);
    return allDone ? "completed" : "pending";
  }, [form.jobs]);

  const statusClass = useMemo(() => {
    switch ((form.jobStatus || "").toLowerCase()) {
      case "completed": return "badge badge-green";
      case "closed": return "badge badge-gray";
      default: return "badge badge-amber";
    }
  }, [form.jobStatus]);

  useEffect(() => {
    const load = async () => {
      if (isCreate) {
        setForm((f) => ({ ...f, jobStatus: autoStatus }));
        return;
      }
      setLoading(true); setErr("");
      try {
        // GET /jobcard/list/:id
        const res = await axios.get(`${API}/jobcard/list/${id}`);
        const d = res.data?.data || {};
        // Normalize server response to UI form
              const jobsDB = Array.isArray(d.jobs) ? d.jobs : null;
              const jobsList = jobsDB
                ? jobsDB.map((s) => ({ description: s.description || "", quantity: s.quantity ?? 1, amount: s.amount ?? "", done: !!s.done }))
                : [];

        setForm({
          jobcardNo: d.jobcardno || d.jobcardNo || d.jobcardID || "",
          jobStatus: String(d.status || d.jobStatus || autoStatus || "pending"),
          date: d.date ? toInputYMD(d.date) : "",
          deliveryDate: d.deliverydate ? toInputYMD(d.deliverydate) : "",
          name: d.customername || d.name || d.customerName || "",
          mobileno: d.mobileno || "",
          regno: d.regno || d.RegNo || "",
          // swap: server has address and kilometers; UI shows kilometers before address per request
          kilometer: d.kilometers || d.kilometer || "",
          address: d.address || "",
          email: d.emailid || d.email || "",
          vehicleModel: d.vehiclemodel || d.vehicleModel || "",
          brand: d.brand || "",
          fuelType: d.fueltype || d.fuelType || "",
          complaint: d.complaint || "",
          jobs: renumber(jobsList.length ? jobsList : [emptyJob()]),
          advancePaid: Number(d.advancepaid || d.advancePaid || 0)
        });
      } catch (e) {
        setErr(e?.response?.data?.message || e?.message || "Failed to load");
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isCreate, API]);

  // Handlers for form fields and jobs
  const onField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const onJob = (i, k, v) =>
    setForm((f) => {
      const next = [...(f.jobs || [])];
      next[i] = { ...next[i], [k]: v };
      return { ...f, jobs: next };
    });

  const addJobRow = () =>
    setForm((f) => ({ ...f, jobs: renumber([...(f.jobs || []), emptyJob()]) }));
  const removeJob = (i) =>
    setForm((f) => ({ ...f, jobs: renumber((f.jobs || []).filter((_, idx) => idx !== i)) }));

  // Validation: require only date, customer name, mobile, regno, vehicle model and brand
  const validate = () => {
    if (!form.date || !isYMD(form.date)) return "Date is required";
    if (!String(form.name).trim()) return "Customer Name is required";
    if (!String(form.mobileno).trim()) return "Mobile No is required";
    if (!String(form.regno).trim()) return "Reg No is required";
    if (!String(form.vehicleModel).trim()) return "Vehicle Model is required";
    if (!String(form.brand).trim()) return "Brand is required";
    return "";
  };

  // Payload mapping (align with server `jobcard` model)
  // Server fields: jobcardno, date (DD-MM-YYYY), customername, mobileno, emailid,
  // regno, address, vehiclemodel, brand, fueltype, kilometers, jobs[], grandtotal, advancepaid, balance, status
  const toPayload = () => {
    const uiStatus = String(form.jobStatus || "pending").toLowerCase();
    const status = uiStatus === "closed" ? "completed" : uiStatus; // server enum: pending|completed|closed
    const ft = String(form.fuelType || "").toLowerCase();

    // use form.jobs as provided by UI
    const combined = (form.jobs || []).map((r, idx) => ({
      sno: idx + 1,
      description: String(r.description || "").trim(),
      quantity: Number(r.quantity || 0),
      amount: Number(r.amount || 0),
      rowtotal: Math.max(0, Number(r.quantity || 0) * Number(r.amount || 0))
    }));

    // Build payload but omit optional fields when empty to avoid server validation errors
    const payload = {
      jobcardno: String(form.jobcardNo || "").trim(),
      status,
      date: toDMY(form.date),
      customername: String(form.name || "").trim(),
      mobileno: String(form.mobileno || "").trim(),
      regno: String(form.regno || "").trim(),
      vehiclemodel: String(form.vehicleModel || "").trim(),
      brand: String(form.brand || "").trim(),
      kilometers: Number(form.kilometer || 0),
      complaint: String(form.complaint || "").trim(),
      advancepaid: Number(form.advancePaid || 0),
      jobs: combined
    };

    if (form.deliveryDate) payload.deliverydate = toDMY(form.deliveryDate);
    if (String(form.address || "").trim()) payload.address = String(form.address || "").trim();
    if (String(form.email || "").trim()) payload.emailid = String(form.email || "").trim();
    if (ft) payload.fueltype = ft;

    return payload;
  };

  const onSave = async () => {
    setSaving(true); setMsg(""); setErr("");
    try {
      const v = validate();
      if (v) { setErr(v); return; }
      const payload = toPayload();
      if (isCreate) {
        // POST /jobcard/create
        const res = await axios.post(`${API}/jobcard/create`, payload);
        const doc = res?.data?.data;
        setMsg("Created");
        if (doc?._id) {
          if (doc.jobcardNo) setForm((f) => ({ ...f, jobcardNo: doc.jobcardNo }));
          navigate(`/jobcard/${doc._id}`, { replace: true });
        }
      } else {
        // PUT /jobcard/update/:id
        await axios.put(`${API}/jobcard/update/${id}`, payload);
        setMsg("Saved");
        // reload to reflect backend-assigned fields
        const check = await axios.get(`${API}/jobcard/list/${id}`);
        const d = check?.data?.data;
        if (d?.jobcardNo) setForm((f) => ({ ...f, jobcardNo: d.jobcardNo }));
      }
    } catch (e) {
      setErr(e?.response?.data?.message || e?.message || (isCreate ? "Create failed" : "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (isCreate) { navigate("/jobcardhome"); return; }
    if (!window.confirm("Delete this job card?")) return;
    try {
      // DELETE /jobcard/delete/:id
      await axios.delete(`${API}/jobcard/delete/${id}`);
      navigate("/jobcardhome", { replace: true });
    } catch (e) {
      setErr(e?.response?.data?.message || e?.message || "Delete failed");
    }
  };

  const onDownloadPdf = async () => {
    try {
      const jspdfNs = await ensureJsPdf();
      const jsPDF = (jspdfNs && jspdfNs.jsPDF) ? jspdfNs.jsPDF : (typeof jspdfNs === 'function' ? jspdfNs : (window && window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : null));
      if (!jsPDF) throw new Error('jsPDF not available');
      const doc = new jsPDF("p", "pt", "a4");
      // try to fetch logo and convert to data URL
      let logoData = null;
      try {
        if (assets && assets.logo) {
          const res = await fetch(assets.logo);
          const blob = await res.blob();
          logoData = await new Promise((res2) => {
            const reader = new FileReader();
            reader.onload = () => res2(reader.result);
            reader.readAsDataURL(blob);
          });
        }
      } catch (e) { /* ignore logo errors */ }
      buildJobcardPdf(doc, form, totals, financials, logoData);
      const fname = `${form.jobcardNo || "JobCard"}-${form.regno || ""}.pdf`.replace(/\s+/g, "_");
      doc.save(fname);
    } catch {
      alert("PDF download failed");
    }
  };
  const onPrintPdf = async () => {
    try {
      const jspdfNs = await ensureJsPdf();
      const jsPDF = (jspdfNs && jspdfNs.jsPDF) ? jspdfNs.jsPDF : (typeof jspdfNs === 'function' ? jspdfNs : (window && window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : null));
      if (!jsPDF) throw new Error('jsPDF not available');
      const doc = new jsPDF("p", "pt", "a4");
      let logoData = null;
      try {
        if (assets && assets.logo) {
          const res = await fetch(assets.logo);
          const blob = await res.blob();
          logoData = await new Promise((res2) => {
            const reader = new FileReader();
            reader.onload = () => res2(reader.result);
            reader.readAsDataURL(blob);
          });
        }
      } catch (e) { /* ignore */ }
      buildJobcardPdf(doc, form, totals, financials, logoData);
      doc.autoPrint();
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);
      const w = window.open(url, "_blank");
      setTimeout(() => w && w.focus(), 300);
    } catch {
      alert("PDF print failed");
    }
  };

  // Generate HTML-based PDF template for download/print
  const generateHtmlPdf = async (download = true) => {
    try {
      // Fetch logo as base64
      let logoBase64 = "";
      try {
        if (assets && assets.logo) {
          const res = await fetch(assets.logo);
          const blob = await res.blob();
          logoBase64 = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(",")[1]); // Get base64 part
            reader.readAsDataURL(blob);
          });
        }
      } catch (e) { /* ignore logo errors */ }

      // Build HTML content
      const dmy = toDMY(form.date);
      const deliveryDmy = toDMY(form.deliveryDate) || "N/A";
      const jobno = String(form.jobcardNo || "");
      const name = String(form.name || "");
      const fuel = String(form.fuelType || "");
      const km = form.kilometer || 0;
      const complaint = String(form.complaint || "");
      const regno = String(form.regno || "");
      const address = String(form.address || "");
      const email = String(form.email || "");
      const model = String(form.vehicleModel || "");
      const brand = String(form.brand || "");
      const mobile = String(form.mobileno || "");

      const jobs = Array.isArray(form.jobs) ? form.jobs : [];
      
      // Build jobs table rows
      const jobRows = jobs.map((job, i) => {
        const amount = Number(job.amount || 0);
        const quantity = Number(job.quantity || 1);
        const rowTotal = amount * quantity;
        return `
          <tr>
            <td>${i + 1}</td>
            <td>${job.description || ""}</td>
            <td class="amount">₹${amount.toLocaleString("en-IN")}</td>
            <td>${quantity}</td>
            <td class="amount">₹${rowTotal.toLocaleString("en-IN")}</td>
          </tr>
        `;
      }).join("");

      const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Job Card PDF - ${jobno || "Job Card"}</title>
<style>
  body {
    font-family: Arial, sans-serif;
    margin: 20px;
    color: #222;
  }
  header {
    text-align: center;
    margin-bottom: 20px;
  }
  header img {
    max-height: 60px;
    margin-bottom: 10px;
  }
  header h1 {
    margin: 0;
    font-size: 22px;
    font-weight: bold;
  }
  header p {
    margin: 2px 0;
    font-size: 12px;
  }
  section.customer, section.job-details {
    margin-bottom: 20px;
  }
  h2 {
    color: #222;
    padding: 8px 10px;
    font-size: 16px;
    margin-bottom: 10px;
    border-bottom: 2px solid #2563eb;
  }
  .details-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 30px;
  }
  .details-grid div {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }
  .details-grid div label {
    font-weight: bold;
    min-width: 120px;
    color: #222;
  }
  .details-grid div span {
    font-weight: normal;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  table thead {
    background-color: #2563eb;
    color: white;
  }
  table th, table td {
    border: 1px solid #ccc;
    padding: 8px;
    text-align: left;
  }
  table th.amount, table td.amount {
    text-align: right;
  }
  tfoot td {
    font-weight: bold;
    font-size: 14px;
  }
  .signatures {
    margin-top: 40px;
    display: flex;
    justify-content: space-between;
  }
  .signature-block {
    text-align: center;
    width: 40%;
  }
  .signature-line {
    border-bottom: 1px solid #222;
    margin-bottom: 6px;
    height: 30px;
  }
  .signature-label {
    font-size: 13px;
  }
  .summary-row {
    display: flex;
    justify-content: space-between;
    margin-top: 15px;
    margin-bottom: 5px;
    padding: 8px 10px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .summary-item {
    font-weight: bold;
    font-size: 12px;
    white-space: nowrap;
  }
</style>
</head>
<body>

<header>
  <img src="data:image/png;base64,${logoBase64}" alt="JRR Automobiles Logo" />
  <h1>JRR Automobiles</h1>
  <p>37, Balaji Nagar 3rd St, Sri Krishna Nagar, Chennai, Tamil Nadu 600095</p>
  <p>Mobile: 91 9600198483 | Email: jrrcarsshine@gmail.com</p>
  
  <div class="summary-row" style="margin-top: 15px; margin-bottom: 5px;">
    <div class="summary-item">Job Card No: <strong>${jobno}</strong></div>
    <div class="summary-item">Date: <strong>${dmy}</strong></div>
    <div class="summary-item">Delivery Date: <strong>${deliveryDmy}</strong></div>
    <div class="summary-item">Reg No: <strong>${regno}</strong></div>
  </div>
</header>

<section class="customer">
  <h2>Customer Details</h2>
  <div class="details-grid">
    <div>
      <label>Name:</label>
      <span>${name}</span>
    </div>
    <div>
      <label>Mobile No:</label>
      <span>${mobile}</span>
    </div>
    <div>
      <label>Email:</label>
      <span>${email}</span>
    </div>
    <div>
      <label>Address:</label>
      <span>${address}</span>
    </div>
    <div>
      <label>Vehicle Model:</label>
      <span>${model}</span>
    </div>
    <div>
      <label>Brand:</label>
      <span>${brand}</span>
    </div>
    <div>
      <label>Fuel Type:</label>
      <span>${fuel}</span>
    </div>
    <div>
      <label>Kilometers:</label>
      <span>${km}</span>
    </div>
    <div>
      <label>Complaint:</label>
      <span>${complaint}</span>
    </div>
  </div>
</section>

<section class="job-details">
  <h2>Job Estimation</h2>
  <table>
    <thead>
      <tr>
        <th>S.No</th>
        <th>Description</th>
        <th class="amount">Amount</th>
        <th>Quantity</th>
        <th class="amount">Row Total</th>
      </tr>
    </thead>
    <tbody>
      ${jobRows}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="4" style="text-align:right;">Total</td>
        <td class="amount">₹${Number(totals.grand || 0).toLocaleString("en-IN")}</td>
      </tr>
    </tfoot>
  </table>
</section>

<section class="signatures">
  <div class="signature-block">
    <div class="signature-line"></div>
    <div class="signature-label">Authorized Signature</div>
  </div>
  <div class="signature-block">
    <div class="signature-line"></div>
    <div class="signature-label">Customer Signature</div>
  </div>
</section>

</body>
</html>
      `;

      if (download) {
        // Convert HTML to PDF using jsPDF
        const jspdfNs = await ensureJsPdf();
        const jsPDF = (jspdfNs && jspdfNs.jsPDF) ? jspdfNs.jsPDF : (typeof jspdfNs === 'function' ? jspdfNs : (window && window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : null));
        if (!jsPDF) throw new Error('jsPDF not available');
        
        // Create a temporary iframe to render HTML
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.top = '-9999px';
        iframe.style.left = '-9999px';
        iframe.style.width = '210mm';
        iframe.style.height = '297mm';
        document.body.appendChild(iframe);
        
        const doc = new jsPDF('p', 'mm', 'a4');
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(htmlContent);
        iframeDoc.close();
        
        // Wait for iframe to load
        await new Promise((resolve) => {
          iframe.onload = resolve;
        });
        
        // Add content to PDF
        const canvas = await html2canvas(iframe.contentWindow.document.body, {
          scale: 2,
          useCORS: true,
          allowTaint: true
        });
        
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 210;
        const pageHeight = 297;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        
        doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          doc.addPage();
          doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        
        // Clean up
        document.body.removeChild(iframe);
        
        // Save PDF
        const filename = `${form.jobcardNo || "JobCard"}-${form.regno || ""}.pdf`.replace(/\s+/g, "_");
        doc.save(filename);
      } else {
        // Print the HTML
        const printWindow = window.open("", "_blank");
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 250);
      }
    } catch (error) {
      console.error("Error generating HTML PDF:", error);
      alert("Failed to generate PDF. Please try again.");
    }
  };

  return (
    <div className="jobcard-page">
        <style>{`
          :root {
            --bg: #ffffff; --panel: #f6f7f9; --text: #0f172a; --muted: #475569; --border: #e5e7eb;
            --brand: #0ea5e9; --btn: #0ea5e9; --btn-contrast: #ffffff; --danger: #ef4444;
            --shadow: 0 1px 2px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.1);
          }
          [data-theme="dark"] {
            --bg: #0b1220; --panel: #0f172a; --text: #e5e7eb; --muted: #94a3b8; --border: #1f2937;
            --brand: #22d3ee; --btn: #22d3ee; --btn-contrast: #0b1220; --danger: #f87171;
            --shadow: 0 1px 2px rgba(0,0,0,0.4), 0 1px 3px rgba(0,0,0,0.5);
          }
          .jobcard-page { min-height: 100vh; background: var(--bg); color: var(--text); padding: 16px 20px 32px; overflow-x: hidden; }
          .topbar { display: grid; grid-template-columns: 1fr auto; align-items: start; margin-bottom: 12px; gap: 12px; }
          .brand { display: flex; align-items: center; gap: 12px; }
          .logo { display: block;
    height: 44px;
    width: auto;
    object-fit: contain;
    filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25));
    user-select: none; }
          .company { font-size: 18px; font-weight: 800; }
          .subtitle { font-size: 12px; color: var(--muted); }

          .status-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
          .badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; border: 1px solid var(--border); }
          .badge-amber { background: #fbbf24; color: #1f2937; }
          .badge-green { background: #22c55e; color: #052e16; }
          .badge-gray  { background: #cbd5e1; color: #0f172a; }

          .actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
          .btn, .btn-ghost, .btn-danger { border: 1px solid transparent; border-radius: 10px; padding: 10px 14px; font-weight: 600; cursor: pointer; transition: 0.15s ease; }
          .btn { background: var(--btn); color: var(--btn-contrast); }
          .btn:hover { filter: brightness(0.95); }
          .btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
          .btn-ghost:hover { background: rgba(148,163,184,0.12); }
          .btn-danger { background: var(--danger); color: #fff; }

          .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; box-shadow: var(--shadow); margin-bottom: 14px; }
          .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
          .row { display: flex; flex-direction: column; gap: 6px; }
          .row label { font-size: 12px; color: var(--muted); }
          .row input, .row select, .row textarea { height: 40px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg); color: var(--text); padding: 0 12px; outline: none; width: 100%; max-width: 100%; }
          .row textarea { height: 90px; padding-top: 10px; }

          .table-wrap { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; box-shadow: var(--shadow); overflow: hidden; }
          table { width: 100%; border-collapse: collapse; table-layout: fixed; }
          th, td { border: 1px solid var(--border); padding: 8px; text-align: left; vertical-align: top; word-wrap: break-word; overflow-wrap: anywhere; }
          tfoot td { font-weight: 700; }

          @media (max-width: 900px) {
            table, thead, tbody, th, td, tr { display: block; }
            thead { display: none; }
            tbody tr { border: 1px solid var(--border); border-radius: 12px; padding: 10px; margin-bottom: 12px; box-shadow: var(--shadow); background: var(--bg); }
            tbody td { border: none; padding: 6px 0; }
          }
        `}</style>

        <div className="topbar">
          <div>
            <div className="brand">
              <img
      src={assets.logo}
      alt="JRR Automobiles"
      className="logo"
      height="56"
      width="auto"
      draggable="false"
    />
              <div>
                <div className="company">JRR Automobiles</div>
                <div className="subtitle">{isCreate ? "New Job Card" : "Edit Job Card"}</div>
              </div>
            </div>
            <div className="status-row">
              <span className={statusClass}>{String(form.jobStatus || "pending").toUpperCase()}</span>
              <span className="badge" style={{ background: "transparent" }}>Job Card: {form.jobcardNo || "-"}</span>
              <select value={form.jobStatus} onChange={(e) => onField("jobStatus", e.target.value)} className="btn-ghost" style={{ height: 36 }}>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
          <div className="actions">
            <button className="btn-ghost" onClick={() => navigate("/jobcardhome")}>← Back</button>
          
            <button className="btn" onClick={onSave} disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            <button className="btn-ghost" type="button" onClick={() => generateHtmlPdf(true)}>Download PDF</button>
            <button className="btn-ghost" type="button" onClick={() => generateHtmlPdf(false)}>Print PDF</button>
            <button className="btn-danger" onClick={onDelete}>{isCreate ? "Cancel" : "Delete"}</button>
          </div>
        </div>

        {err && <div className="panel" style={{ color: "#ef4444" }}>{err}</div>}
        {msg && <div className="panel" style={{ color: "#16a34a" }}>{msg}</div>}

        <div className="panel">
          <div className="grid-3">
            <div className="row">
              <label>Grand Total </label>
              <input value={`₹ ${Number(totals.grand || 0).toLocaleString("en-IN")}`} readOnly />
            </div>
            <div className="row">
                <label>Advance </label>
                <input
                  type="text"
                  value={form.advancePaid !== undefined && form.advancePaid !== null ? `₹ ${Number(form.advancePaid || 0).toLocaleString("en-IN")}` : ""}
                  onChange={(e) => {
                    // strip non-numeric characters (allow dot and minus) and set numeric value
                    const raw = String(e.target.value).replace(/[^0-9.-]/g, "");
                    const num = raw === "" ? "" : Number(raw);
                    onField("advancePaid", num);
                  }}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="₹ 0"
                  aria-label="Advance Paid"
                />
            </div>
            <div className="row">
              <label>Balance </label>
              <input value={`₹ ${Number(financials.balance || 0).toLocaleString("en-IN")}`} readOnly />
            </div>
          </div>
        </div>

        <div className="panel">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: 10 }}>
            <div className="row">
              <label>Date</label>
              <input type="date" value={form.date} onChange={(e) => onField("date", e.target.value)} />
            </div>
            <div className="row">
              <label>Delivery Date</label>
              <input type="date" value={form.deliveryDate} onChange={(e) => onField("deliveryDate", e.target.value)} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: 10, marginTop: 10 }}>
            <div className="row">
              <label>Customer Name</label>
              <input value={form.name} onChange={(e) => onField("name", e.target.value)}  />
            </div>
            <div className="row">
              <label>Mobile No</label>
              <input value={form.mobileno} onChange={(e) => onField("mobileno", e.target.value)} />
            </div>
          </div>

          <div className="grid-3" style={{ marginTop: 10 }}>
            <div className="row">
              <label>Email</label>
              <input value={form.email} onChange={(e) => onField("email", e.target.value)}  />
            </div>
            <div className="row">
              <label>Reg No</label>
              <input value={form.regno} onChange={(e) => onField("regno", e.target.value.toUpperCase())}  />
            </div>
            <div className="row">
              <label>Kilometers</label>
              <input type="number" value={form.kilometer} onChange={(e) => onField("kilometer", e.target.value)}  />
            </div>
          </div>

          <div className="grid-3" style={{ marginTop: 10 }}>
            <div className="row">
              <label>Complaint</label>
              <input value={form.complaint} onChange={(e) => onField("complaint", e.target.value)} />
            </div>
            <div className="row">
              <label>Vehicle Model</label>
              <input value={form.vehicleModel} onChange={(e) => onField("vehicleModel", e.target.value)}  />
            </div>
            <div className="row">
              <label>Brand</label>
              <input value={form.brand} onChange={(e) => onField("brand", e.target.value)}  />
            </div>
            <div className="row">
              <label>Fuel Type</label>
              <select value={form.fuelType} onChange={(e) => onField("fuelType", e.target.value)}>
                <option value="">Select</option>
                <option value="petrol">Petrol</option>
                <option value="diesel">Diesel</option>
                <option value="ev">EV</option>
              </select>
            </div>
          </div>

          <div className="grid-3" style={{ marginTop: 10 }}>
            <div className="row">
              <label>Address</label>
              <input value={form.address} onChange={(e) => onField("address", e.target.value)}  />
            </div>
          </div>

        
        </div>

        {/* Jobs */}
        <div className="panel">
          <div className="row">
            <label>Jobs</label>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 80 }}>S.No</th>
                    <th>Description</th>
                    <th style={{ width: 140 }}>Amount (₹)</th>
                    <th style={{ width: 120 }}>Qty</th>
                    <th style={{ width: 160 }}>Row Total (₹)</th>
                    <th style={{ width: 120 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {renumber(form.jobs || []).map((s, i) => {
                    const amt = Number(s.amount || 0);
                    const qty = Number(s.quantity ?? 1);
                    const row = Math.max(0, amt * qty);
                    return (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td><input value={s.description} onChange={(e) => onJob(i, "description", e.target.value)}  /></td>
                        <td><input type="number" value={s.amount} onChange={(e) => onJob(i, "amount", e.target.value)} min={0} /></td>
                        <td><input type="number" value={s.quantity} onChange={(e) => onJob(i, "quantity", e.target.value)} min={0} /></td>
                        <td><input value={`₹ ${row.toLocaleString("en-IN")}`} readOnly /></td>
                        <td><button className="btn-ghost" onClick={() => removeJob(i)}>Remove</button></td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td colSpan={5}>₹ {Number(totals.jobs || 0).toLocaleString("en-IN")}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div style={{ marginTop: 8 }}>
              <button className="btn-ghost" onClick={addJobRow}>+ Add Job</button>
            </div>
          </div>
        </div>
      </div>
    );
  }
