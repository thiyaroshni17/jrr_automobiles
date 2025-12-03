import React, { useContext, useEffect, useState } from "react";
import {AppContent} from "../context/context";
import { useNavigate } from "react-router-dom";
import assets from "../assets/assets";
import axios from "axios";
import html2canvas from "html2canvas";

export default function VehicleHistoryPage() {
  const { backendurl } = useContext(AppContent);
  const navigate = useNavigate();
  const [vehicleNo, setVehicleNo] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [history, setHistory] = useState(null);

  // PDF generation functions (HTML-based like Jobcard page)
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

  const downloadPdf = async () => {
    if (!history) return;
    await generateHtmlPdf(true);
  };

  const printPdf = async () => {
    if (!history) return;
    await generateHtmlPdf(false);
  };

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
      const vehicleNo = String(history.vehicleNo || "");
      const customerName = String(history.customer?.name || "");
      const customerMobile = String(history.customer?.mobileNo || "");
      const totalVisits = history.totalVisits || 0;
      const grandTotal = history.grandTotal || 0;
      const records = Array.isArray(history.history) ? history.history : [];

// Build bill copy history table rows with remarks as separate row
      const billCopyRows = (history.billCopyHistory || []).map((record, i) => {
        const date = new Date(record.createdAt).toLocaleDateString();
        const billNo = record.billNo || "N/A";
        const jobcardNo = record.jobcardNo || "N/A";
        const services = record.services?.join(', ') || 'General service';
        const complaint = record.complaint || 'N/A';
        const remarks = record.remarks || 'N/A';
        const grandTotal = record.grandTotal || record.totalAmount || 0;
        return `
          <tr>
            <td>${i + 1}</td>
            <td>${date}</td>
            <td>${billNo}</td>
            <td>${jobcardNo}</td>
            <td class="services">${services}</td>
            <td class="services">${complaint}</td>
            <td class="amount">₹${Number(grandTotal).toLocaleString('en-IN')}</td>
          </tr>
          <tr style="background-color: #f8fafc;">
            <td colspan="2" style="font-weight: 600; color: #475569; width: 180px;">Remarks:</td>
            <td colspan="6" style="color: #0f172a;">${remarks}</td>
          </tr>
        `;
      }).join("");

      const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Vehicle History PDF - ${vehicleNo || "Vehicle History"}</title>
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
  section.customer, section.history, section.billcopies {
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
    min-width: 140px;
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
    font-weight: bold;
  }
  table td.services {
    max-width: 200px;
    overflow-wrap: break-word;
  }
  tfoot td {
    font-weight: bold;
    font-size: 14px;
    background-color: #f8fafc;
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
    background-color: #f8fafc;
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
    <div class="summary-item">Vehicle No: <strong>${vehicleNo}</strong></div>
    <div class="summary-item">Customer: <strong>${customerName}</strong></div>
    <div class="summary-item">Mobile: <strong>${customerMobile}</strong></div>
    <div class="summary-item">Total Visits: <strong>${totalVisits}</strong></div>
  </div>
</header>

<section class="customer">
  <h2>Vehicle & Customer Information</h2>
  <div class="details-grid">
    <div>
      <label>Vehicle Registration No:</label>
      <span>${vehicleNo}</span>
    </div>
    <div>
      <label>Customer Name:</label>
      <span>${customerName}</span>
    </div>
    <div>
      <label>Mobile No:</label>
      <span>${customerMobile}</span>
    </div>
    <div>
      <label>Email:</label>
      <span>${history.customer?.email || "N/A"}</span>
    </div>
    <div>
      <label>Vehicle Model:</label>
      <span>${history.customer?.vehicleModel || "N/A"}</span>
    </div>
    <div>
      <label>Brand:</label>
      <span>${history.customer?.brand || "N/A"}</span>
    </div>
    <div>
      <label>Fuel Type:</label>
      <span>${history.customer?.fuelType || "N/A"}</span>
    </div>
    <div>
      <label>Address:</label>
      <span>${history.customer?.address || "N/A"}</span>
    </div>
    <div>
      <label>Total Visits:</label>
      <span>${totalVisits}</span>
    </div>
    <div>
      <label>Grand Total:</label>
      <span>₹${Number(grandTotal).toLocaleString('en-IN')}</span>
    </div>
  </div>
</section>

<section class="billcopies">
  <h2>Bill Copy History (${history.billCopyHistory?.length || 0} entries)</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 60px">S.No</th>
        <th style="width: 120px">Date</th>
        <th style="width: 100px">Bill No</th>
        <th style="width: 100px">Jobcard No</th>
        <th>Services</th>
        <th>Complaint</th>
        <th style="width: 140px">Grand Total</th>
      </tr>
    </thead>
    <tbody>
      ${billCopyRows}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="6" style="text-align:right;">GRAND TOTAL</td>
        <td class="amount">₹${Number(history.billCopyHistory?.reduce((sum, rec) => sum + (rec.grandTotal || 0), 0)).toLocaleString('en-IN')}</td>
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
        const filename = `${history.vehicleNo || "VehicleHistory"}.pdf`.replace(/\s+/g, "_");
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

  const searchVehicle = async () => {
    if (!vehicleNo.trim()) {
      setErr("Please enter vehicle number");
      return;
    }

    setLoading(true);
    setErr("");
    console.log("🔍 Frontend: Searching for vehicle:", vehicleNo);
    console.log("🔍 Frontend: Backend URL:", backendurl);
    console.log("🔍 Frontend: Full API URL:", `${backendurl}/vehicle-history?vehicleNo=${encodeURIComponent(vehicleNo.trim())}`);
    
    try {
      const res = await axios.get(
        `${backendurl}/vehicle-history?vehicleNo=${encodeURIComponent(vehicleNo.trim())}`
      );
      console.log("🔍 Frontend: API Response Status:", res.status);
      console.log("🔍 Frontend: API Response Data:", res.data);
      console.log("🔍 Frontend: History data type:", typeof res.data);
      console.log("🔍 Frontend: History data keys:", Object.keys(res.data || {}));
      
      setHistory(res.data);
    } catch (e) {
      console.error("❌ Frontend: API Error:", e);
      console.error("❌ Frontend: Error Response:", e?.response?.data);
      setErr(e?.response?.data?.message || e?.message || "No records found");
      setHistory(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') searchVehicle();
  };

  const fmtAmount = (n) => 
    typeof n === "number" ? `₹${n.toLocaleString('en-IN')}` : "₹0";

  return (
    <div className="vehicle-history-page" style={{
      "--bg": "#ffffff", "--panel": "#f6f7f9", "--text": "#0f172a",
      "--muted": "#475569", "--border": "#e5e7eb", "--brand": "#0ea5e9",
      "--btn": "#0ea5e9", "--btn-contrast": "#ffffff", "--danger": "#ef4444",
      "--shadow": "0 1px 2px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.1)"
    }}>
      <style>{`
        .vehicle-history-page { min-height: 100vh; background: var(--bg); color: var(--text); padding: 16px 20px 32px; }
        .topbar { display: grid; grid-template-columns: 1fr auto; align-items: center; margin-bottom: 12px; gap: 12px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .btn-ghost { border: 1px solid var(--border); background: transparent; color: var(--text); border-radius: 10px; padding: 10px 14px; font-weight: 600; cursor: pointer; transition: 0.15s ease; }
        .btn-ghost:hover { background: rgba(148,163,184,0.12); }
        .btn-ghost:disabled { opacity: 0.6; cursor: not-allowed; }
        .logo { height: 44px; width: auto; object-fit: contain; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25)); }
        .company { font-size: 18px; font-weight: 800; }
        .subtitle { font-size: 12px; color: var(--muted); }
        .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 20px; box-shadow: var(--shadow); margin-bottom: 14px; }
        .search-section { display: flex; gap: 12px; align-items: end; max-width: 500px; }
        .row { display: flex; flex-direction: column; gap: 6px; flex: 1; }
        .row label { font-size: 12px; color: var(--muted); }
        .row input { height: 40px; border: 1px solid var(--border); border-radius: 10px; padding: 0 12px; background: var(--bg); color: var(--text); }
        .btn { border-radius: 10px; padding: 10px 20px; font-weight: 600; cursor: pointer; border: 1px solid transparent; background: var(--btn); color: var(--btn-contrast); height: 40px; }
        .btn:hover { filter: brightness(0.95); }
        .btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .vehicle-info { background: white; border-radius: 10px; padding: 16px; border-left: 4px solid var(--brand); margin-bottom: 20px; }
        .vehicle-reg { font-size: 24px; font-weight: 800; color: var(--brand); }
        .customer-info { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid var(--border); padding: 12px 8px; text-align: left; }
        th { background: rgba(14,165,233,0.1); font-weight: 600; }
        .services { font-size: 13px; color: var(--muted); max-width: 200px; }
        .grand-total { background: var(--brand); color: white; font-weight: 700; text-align: right; padding: 12px 20px; border-radius: 10px; margin-top: 12px; }
        .empty-state { text-align: center; padding: 40px 20px; color: var(--muted); }
        @media (max-width: 920px) {
          .search-section { flex-direction: column; align-items: stretch; }
          .customer-info { grid-template-columns: 1fr; }
          table { font-size: 14px; }
          th, td { padding: 8px 4px; }
        }
      `}</style>

      <div className="topbar">
        <div className="brand">
          <img src={assets.logo} alt="JRR Automobiles" className="logo" height="56" draggable="false" />
          <div>
            <div className="company">JRR Automobiles</div>
            <div className="subtitle">Vehicle History</div>
          </div>
        </div>
        <div className="actions">
          <button className="btn-ghost" onClick={() => navigate("/home")}>← Dashboard</button>
          <button className="btn-ghost" onClick={downloadPdf} disabled={loading || !history}>Download PDF</button>
          <button className="btn-ghost" onClick={printPdf} disabled={loading || !history}>Print PDF</button>
        </div>
      </div>

      {err && <div className="panel" style={{ color: "#ef4444" }}>{err}</div>}

      <div className="panel">
        <div className="search-section">
          <div className="row">
            <label>Vehicle Registration No</label>
            <input
              type="text"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
              onKeyPress={handleKeyPress}
              placeholder="DL01AB1234"
              style={{ textTransform: 'uppercase' }}
            />
          </div>
          <div className="row">
            <button className="btn" onClick={searchVehicle} disabled={loading}>
              {loading ? "Searching..." : "Search Vehicle"}
            </button>
          </div>
        </div>
      </div>

      {history && (
        <>
          {console.log("🔍 Frontend: Rendering history data:", history)}
          {/* Vehicle & Customer Info */}
          <div className="panel">
            <div className="vehicle-info">
              <div className="vehicle-reg">{history.vehicleNo}</div>
              <div className="customer-info">
                {history.customer ? (
                  <>
                    <div><strong>Customer:</strong> {history.customer.name}</div>
                    <div><strong>Mobile:</strong> {history.customer.mobileNo}</div>
                    <div><strong>Email:</strong> {history.customer.email || "N/A"}</div>
                    <div><strong>Address:</strong> {history.customer.address || "N/A"}</div>
                    <div><strong>Vehicle Model:</strong> {history.customer.vehicleModel || "N/A"}</div>
                    <div><strong>Brand:</strong> {history.customer.brand || "N/A"}</div>
                    <div><strong>Fuel Type:</strong> {history.customer.fuelType || "N/A"}</div>
                  </>
                ) : (
                  <div>No customer details found</div>
                )}
                <div><strong>Total Visits:</strong> {history.totalVisits}</div>
                <div><strong>Bill Copy Total:</strong> {fmtAmount(history.billCopyHistory?.reduce((sum, rec) => sum + (rec.grandTotal || 0), 0) || 0)}</div>
              </div>
            </div>
          </div>

          {/* Bill Copy History Table */}
          <div className="panel">
            <h3 style={{ margin: "0 0 16px 0", color: "var(--text)" }}>
              Bill Copy History ({history.billCopyHistory?.length || 0} visits)
            </h3>
            <table>
              <thead>
                <tr>
                  <th style={{ width: "140px" }}>Date</th>
                  <th style={{ width: "100px" }}>Bill No</th>
                  <th style={{ width: "100px" }}>Jobcard No</th>
                  <th>Services</th>
                  <th>Complaint</th>
                  <th style={{ width: "140px" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {history.billCopyHistory && history.billCopyHistory.length > 0 ? (
                  history.billCopyHistory.map((record, idx) => (
                    <>
                      <tr key={idx}>
                        <td>{new Date(record.createdAt).toLocaleDateString()}</td>
                        <td>{record.billNo || "N/A"}</td>
                        <td>{record.jobcardNo || "N/A"}</td>
                        <td className="services">
                          {Array.isArray(record.services) ? record.services.join(', ') : (record.services || 'General service')}
                        </td>
                        <td className="services">
                          {record.complaint || 'N/A'}
                        </td>
                        <td style={{ fontWeight: 600, color: "var(--brand)" }}>
                          {fmtAmount(record.grandTotal)}
                        </td>
                      </tr>
                      <tr key={`remarks-${idx}`} style={{ backgroundColor: 'var(--panel)' }}>
                        <td colSpan={2} style={{ fontWeight: 600, color: 'var(--muted)', width: '240px' }}>Remarks:</td>
                        <td colSpan={4} style={{ color: 'var(--text)' }}>
                          {record.remarks || 'N/A'}
                        </td>
                      </tr>
                    </>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                      No bill copy history found
                    </td>
                  </tr>
                )}
                <tr>
                  <td colSpan={5} style={{ textAlign: 'right', fontWeight: 700 }}>
                    BILL COPY TOTAL
                  </td>
                  <td style={{ fontWeight: 800, color: "var(--brand)" }}>
                    {fmtAmount(history.billCopyHistory?.reduce((sum, rec) => sum + (rec.grandTotal || 0), 0) || 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {!history && !loading && !err && (
        <div className="panel empty-state">
          Enter vehicle registration number above to view service history
        </div>
      )}
    </div>
  );
}

