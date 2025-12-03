import React, { useEffect, useState, useMemo, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { AppContent } from "../context/context";
import assets from "../assets/assets";
import html2canvas from "html2canvas";

// YYYY-MM-DD -> DD-MM-YYYY
const toDMY = (ymd) => {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "";
  const [y, m, d] = ymd.split("-");
  return `${d}-${m}-${y}`;
};

// Ensure jsPDF + AutoTable are loaded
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

// Generate HTML-based PDF template for download/print
const generateHtmlPdf = async (form, totals, advanceHistory, download = true) => {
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
    const billNo = String(form.billcopyno || "");
    const customerName = String(form.customername || "");
    const mobileNo = String(form.mobileno || "");
    const email = String(form.email || "");
    const regNo = String(form.regno || "");
    const vehicleModel = String(form.vehiclemodel || "");
    const brand = String(form.brand || "");
    const fuelType = String(form.fueltype || "");
    const kilometers = form.kilometers || "";
    const complaint = String(form.complaint || "");
    const address = String(form.address || "");
    const jobcardNo = String(form.jobcardno || "");
    const remarks = String(form.remarks || "");

    const spares = Array.isArray(form.spares) ? form.spares : [];
    const labors = Array.isArray(form.labors) ? form.labors : [];
    
    // Build spares table rows
    const spareRows = spares.map((spare, i) => {
      const amount = Number(spare.amount || 0);
      const qty = Number(spare.qty || 1);
      const rowTotal = amount * qty;
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${spare.description || ""}</td>
          <td class="amount">₹${amount.toLocaleString("en-IN")}</td>
          <td>${qty}</td>
          <td class="amount">₹${rowTotal.toLocaleString("en-IN")}</td>
        </tr>
      `;
    }).join("");

    // Build labors table rows
    const laborRows = labors.map((labor, i) => {
      const amount = Number(labor.amount || 0);
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${labor.description || ""}</td>
          <td class="amount">₹${amount.toLocaleString("en-IN")}</td>
        </tr>
      `;
    }).join("");

    // Build advance history table rows
    const advanceRows = advanceHistory.map((advance, i) => {
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${advance.date || ""}</td>
          <td>${advance.modeOfPayment || ""}</td>
          <td class="amount">₹${Number(advance.amount || 0).toLocaleString("en-IN")}</td>
        </tr>
      `;
    }).join("");

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Bill Copy PDF - ${billNo || "Bill Copy"}</title>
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
  section.customer, section.bill-details, section.spares, section.labors, section.advance-history {
    margin-bottom: 20px;
  }
  section.summary, section.remarks, section.signatures {
    margin-bottom: 20px;
  }
  /* Page break styles for multi-page layout */
  @media print {
    section.advance-history {
      page-break-before: always;
    }
    /* Keep summary, remarks, and signatures together on the same page */
    section.summary, section.remarks, section.signatures {
      page-break-before: avoid;
      page-break-inside: avoid;
    }
    /* Remove browser default headers and footers */
    @page {
      margin: 0;
    }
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
  /* Ensure consistent S.No column width across all tables */
  table th:nth-child(1), table td:nth-child(1) {
    width: 60px;
    text-align: center;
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
  .remarks {
    margin-top: 15px;
    padding: 15px;
    border: 2px solid #e2e8f0;
    border-radius: 12px;
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
  }
  .remarks h3 {
    margin: 0 0 12px 0;
    font-size: 14px;
    color: #1f2937;
    font-weight: 700;
    letter-spacing: 0.2px;
  }
  .remarks p {
    margin: 0;
    font-size: 13px;
    color: #475569;
    line-height: 1.6;
  }
  .remarks textarea {
    width: 100%;
    min-height: 100px;
    padding: 12px 14px;
    border: 2px solid #e2e8f0;
    border-radius: 8px;
    background: white;
    color: #1f2937;
    font-size: 13px;
    line-height: 1.5;
    resize: vertical;
    outline: none;
    transition: all 0.2s ease;
    box-sizing: border-box;
  }
  .remarks textarea:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    transform: translateY(-1px);
  }
  .remarks textarea::placeholder {
    color: #94a3b8;
    font-style: italic;
  }
</style>
</head>
<body>

<header>
  <img src="data:image/png;base64,${logoBase64}" alt="JRR Automobiles Logo" />
  <h1>JRR Automobiles</h1>
  <p>37, Balaji Nagar 3rd St, Sri Krishna Nagar, Chennai, Tamil Nadu 600095</p>
  <p>Mobile: 91 9600198483 | Email: jrrcarsshine@gmail.com</p>
  
  <div class="summary-row">
    <div class="summary-item">Bill No: <strong>${billNo}</strong></div>
    <div class="summary-item">Date: <strong>${dmy}</strong></div>
    <div class="summary-item">Job Card No: <strong>${jobcardNo}</strong></div>
    <div class="summary-item">Reg No: <strong>${regNo}</strong></div>
  </div>
</header>

<section class="customer">
  <h2>Customer Details</h2>
  <div class="details-grid">
    <div>
      <label>Name:</label>
      <span>${customerName}</span>
    </div>
    <div>
      <label>Mobile No:</label>
      <span>${mobileNo}</span>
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
      <span>${vehicleModel}</span>
    </div>
    <div>
      <label>Brand:</label>
      <span>${brand}</span>
    </div>
    <div>
      <label>Fuel Type:</label>
      <span>${fuelType}</span>
    </div>
    <div>
      <label>Kilometers:</label>
      <span>${kilometers}</span>
    </div>
    <div>
      <label>Complaint:</label>
      <span>${complaint}</span>
    </div>
  </div>
</section>

<section class="spares">
  <h2>Spares</h2>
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
      ${spareRows}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="4" style="text-align:right;">Spares Total</td>
        <td class="amount">₹${Number(totals.spares || 0).toLocaleString("en-IN")}</td>
      </tr>
    </tfoot>
  </table>
</section>

<section class="labors">
  <h2>Labors</h2>
  <table>
    <thead>
      <tr>
        <th>S.No</th>
        <th>Description</th>
        <th class="amount">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${laborRows}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2" style="text-align:right;">Labors Total</td>
        <td class="amount">₹${Number(totals.labors || 0).toLocaleString("en-IN")}</td>
      </tr>
    </tfoot>
  </table>
</section>

<!-- Page Break: Advance Payment History starts on new page -->
<section class="advance-history">
  <h2>Advance Payment History</h2>
  <table>
    <thead>
      <tr>
        <th>S.No</th>
        <th>Date</th>
        <th>Mode of Payment</th>
        <th class="amount">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${advanceRows}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="3" style="text-align:right;">Total Advance</td>
        <td class="amount">₹${Number(advanceHistory.reduce((sum, item) => sum + Number(item.amount || 0), 0)).toLocaleString("en-IN")}</td>
      </tr>
    </tfoot>
  </table>
</section>

<section class="summary">
  <h2>Summary</h2>
  <table>
    <tbody>
      <tr>
        <td style="text-align:right;">Spares Total:</td>
        <td class="amount">₹${Number(totals.spares || 0).toLocaleString("en-IN")}</td>
      </tr>
      <tr>
        <td style="text-align:right;">Labors Total:</td>
        <td class="amount">₹${Number(totals.labors || 0).toLocaleString("en-IN")}</td>
      </tr>
      <tr>
        <td style="text-align:right; font-weight: bold;">Grand Total:</td>
        <td class="amount" style="font-weight: bold;">₹${Number(totals.grand || 0).toLocaleString("en-IN")}</td>
      </tr>
      <tr>
        <td style="text-align:right;">Advance Paid:</td>
        <td class="amount">₹${Number(form.advancepaid || 0).toLocaleString("en-IN")}</td>
      </tr>
      <tr>
        <td style="text-align:right; color: #2563eb; font-weight: bold;">Balance:</td>
        <td class="amount" style="color: #2563eb; font-weight: bold;">₹${Number(form.balance || 0).toLocaleString("en-IN")}</td>
      </tr>
    </tbody>
  </table>
</section>

${remarks ? `
<section class="remarks">
  <h3>Remarks</h3>
  <p>${remarks}</p>
</section>
` : `
<section class="remarks">
  <h3>Remarks</h3>
  <p>No additional remarks</p>
</section>
`}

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
      const filename = `BillCopy-${billNo || "BC"}-${regNo || ""}.pdf`.replace(/\s+/g, "_");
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

// Build PDF for Bill Copy
const buildBillCopyPdf = (doc, form, totals, advanceHistory, logoDataUrl) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  let y = margin;
  
  // Remove default page numbers and headers by overriding the footer function
  doc.setProperties({
    title: 'Bill Copy Invoice',
    subject: 'Bill Copy Invoice',
    author: 'JRR Automobiles',
    creator: 'JRR Automobiles',
    producer: 'JRR Automobiles'
  });

  // Company Details
  const companyName = "JRR Automobiles";
  const companyAddress = "37, Balaji Nagar 3rd St, Sri Krishna Nagar, Chennai, Tamil Nadu 600095";
  const companyMobile = "+91 9600198483";
  const companyEmail = "jrrcarshine@gmail.com";
  const companyGSTIN = "33AAACR5055K1Z0";

  // Form Data
  const dmy = toDMY(form.date);
  const billNo = String(form.billcopyno || "");
  const customerName = String(form.customername || "");
  const mobileNo = String(form.mobileno || "");
  const email = String(form.email || "");
  const regNo = String(form.regno || "");
  const vehicleModel = String(form.vehiclemodel || "");
  const brand = String(form.brand || "");
  const fuelType = String(form.fueltype || "");
  const kilometers = form.kilometers || "";
  const address = String(form.address || "");
  const jobcardNo = String(form.jobcardno || "");
  const remarks = String(form.remarks || "");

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
  doc.text("BILL COPY INVOICE", pageWidth / 2, y, { align: "center" });

  // Divider line
  y += 6;
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);

  // =================== CUSTOMER DETAILS ===================
  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("CUSTOMER DETAILS", margin, y);
  
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  
  doc.text(`Customer Name: ${customerName}`, margin, y); y += 4.5;
  doc.text(`Mobile: ${mobileNo}`, margin, y); y += 4.5;
  doc.text(`Email: ${email}`, margin, y); y += 4.5;
  doc.text(`Reg No: ${regNo}`, margin, y); y += 4.5;
  doc.text(`Vehicle Model: ${vehicleModel}`, margin, y); y += 4.5;
  doc.text(`Brand: ${brand}`, margin, y); y += 4.5;
  doc.text(`Fuel Type: ${fuelType}`, margin, y); y += 4.5;
  doc.text(`Kilometers: ${kilometers}`, margin, y); y += 4.5;
  doc.text(`Job Card No: ${jobcardNo}`, margin, y); y += 4.5;
  
  // Address (wrap text)
  const addressText = doc.splitTextToSize(`Address: ${address}`, 65);
  doc.text(addressText, margin, y);
  
  const customerDetailsEndY = y + (addressText.length * 4);

  // BILL DETAILS (Right Column)
  const rightColX = pageWidth / 2 + 5;
  y = margin + 28;
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("BILL DETAILS", rightColX, y);
  
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  
  doc.text(`Bill No: ${billNo}`, rightColX, y); y += 4.5;
  doc.text(`Date: ${dmy}`, rightColX, y); y += 4.5;

  y = customerDetailsEndY + 8;

  // =================== SPARES TABLE ===================
  if (form.spares && form.spares.length > 0 && typeof doc.autoTable === "function") {
    const sparesData = form.spares.map((s, i) => {
      const amt = Number(s.amount) || 0;
      const qty = Number(s.qty) ?? 1;
      const rowTotal = amt * qty;
      return [
        String(s.sno ?? i + 1),
        String(s.description || ""),
        `${Number(amt).toLocaleString('en-IN')}`,
        String(qty),
        `${Number(rowTotal).toLocaleString('en-IN')}`
      ];
    });

    doc.autoTable({
      startY: y,
      head: [["S.No", "Description", "Amount (₹)", "Qty", "Row Total (₹)"]],
      body: sparesData,
      theme: "striped",
      margin: { left: margin, right: margin },
      styles: { font: "helvetica", fontSize: 9, cellPadding: 4 },
      bodyStyles: { valign: "middle" },
      columnStyles: {
        0: { cellWidth: 25, halign: "center" },
        1: { cellWidth: 95, halign: "left" },
        2: { cellWidth: 55, halign: "right" },
        3: { cellWidth: 25, halign: "center" },
        4: { cellWidth: 65, halign: "right" }
      },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 248, 255] }
    });

    y = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY + 8 : y + 60;
  }

  // =================== LABORS TABLE ===================
  if (form.labors && form.labors.length > 0 && typeof doc.autoTable === "function") {
    const laborsData = form.labors.map((l, i) => {
      const amt = Number(l.amount) || 0;
      return [
        String(l.sno ?? i + 1),
        String(l.description || ""),
        `${Number(amt).toLocaleString('en-IN')}`
      ];
    });

    doc.autoTable({
      startY: y,
      head: [["S.No", "Description", "Amount (₹)"]],
      body: laborsData,
      theme: "striped",
      margin: { left: margin, right: margin },
      styles: { font: "helvetica", fontSize: 9, cellPadding: 4 },
      bodyStyles: { valign: "middle" },
      columnStyles: {
        0: { cellWidth: 25, halign: "center" },
        1: { cellWidth: 140, halign: "left" },
        2: { cellWidth: 75, halign: "right" }
      },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 248, 255] }
    });

    y = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY + 8 : y + 40;
  }

  // =================== ADVANCE PAYMENT HISTORY TABLE ===================
  // Add page break before advance history
  if (advanceHistory && advanceHistory.length > 0 && typeof doc.autoTable === "function") {
    // Check if we need a new page
    if (y > pageHeight - 100) {
      doc.addPage();
      y = margin;
    } else {
      // Add some space before advance history
      y += 10;
    }
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("ADVANCE PAYMENT HISTORY", margin, y);
    y += 10;
    
    const advanceData = advanceHistory.map((adv, i) => [
      String(i + 1),
      adv.date || "",
      adv.modeOfPayment || "",
      `${Number(adv.amount || 0).toLocaleString('en-IN')}`
    ]);

    doc.autoTable({
      startY: y,
      head: [["S.No", "Date", "Mode of Payment", "Amount (₹)"]],
      body: advanceData,
      theme: "striped",
      margin: { left: margin, right: margin },
      styles: { font: "helvetica", fontSize: 9, cellPadding: 4 },
      bodyStyles: { valign: "middle" },
      columnStyles: {
        0: { cellWidth: 25, halign: "center" },
        1: { cellWidth: 55, halign: "center" },
        2: { cellWidth: 75, halign: "left" },
        3: { cellWidth: 65, halign: "right" }
      },
      headStyles: { fillColor: [100, 116, 139], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 248, 255] }
    });

    y = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY + 12 : y + 50;
  }

  // =================== SUMMARY SECTION ===================
  // Ensure we have enough space for summary, remarks, and signatures on this page
  if (y > pageHeight - 150) {
    doc.addPage();
    y = margin;
  }
  
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Summary values on the right
  const summaryX = pageWidth - margin - 80;
  const summaryValueX = pageWidth - margin - 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  
  doc.text("Spares Total:", summaryX, y);
  doc.text(`₹${Number(totals.spares || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  y += 5;

  doc.text("Labors Total:", summaryX, y);
  doc.text(`₹${Number(totals.labors || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Grand Total:", summaryX, y);
  doc.text(`₹${Number(totals.grand || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Advance Paid:", summaryX, y);
  doc.text(`₹${Number(form.advancepaid || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(37, 99, 235);
  doc.text("Balance:", summaryX, y);
  doc.text(`₹${Number(form.balance || 0).toLocaleString("en-IN")}`, summaryValueX, y, { align: "right" });
  doc.setTextColor(0, 0, 0);

  // =================== REMARKS SECTION ===================
  if (remarks && remarks.trim()) {
    // Ensure we have enough space for remarks and signatures
    if (y > pageHeight - 80) {
      doc.addPage();
      y = margin;
    }
    
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Remarks:", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const remarksText = doc.splitTextToSize(remarks, pageWidth - 2 * margin);
    doc.text(remarksText, margin, y);
    y += (remarksText.length * 4) + 12;
  }

  // =================== SIGNATURE SECTION ===================
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  const lineY = Math.max(y, pageHeight - 50);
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

  // Footer removed to avoid page numbers and timestamps
};

// SNO + id helpers
const makeId = () => Math.random().toString(36).slice(2, 9);
const makeSpare = () => ({ id: makeId(), description: "", qty: 1, amount: "", rowtotal: 0 });
const makeLabor = () => ({ id: makeId(), description: "", amount: "" });
function renumber(rows) {
  return rows.map((r, idx) => ({ ...r, sno: idx + 1 }));
}

export default function BillCopy() {
  const { id } = useParams();
  const isCreate = !id;
  const navigate = useNavigate();
  const { backendurl } = useContext(AppContent);
  const API = backendurl || "/jrr";

  // Use same look-and-feel variables as Jobcard
  useEffect(() => {
    if (!document.getElementById("billcopy-jobcard-style")) {
      const s = document.createElement("style");
      s.id = "billcopy-jobcard-style";
      s.innerHTML = `
        :root { --bg:#ffffff; --panel:#f6f7f9; --text:#0f172a; --muted:#475569; --border:#e5e7eb; --brand:#0ea5e9; --btn:#0ea5e9; --btn-contrast:#ffffff; --danger:#ef4444; --shadow: 0 1px 2px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.1); }
        .billcopy-page { min-height:100vh; background:var(--bg); color:var(--text); padding:16px 20px 32px; }
        .topbar { display: grid; grid-template-columns: 1fr auto; align-items: center; margin-bottom: 12px; gap:12px; }
        .brand { display:flex; align-items:center; gap:12px; }
        .logo { height:44px; width:auto; object-fit:contain; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25)); }
        .company { font-size:18px; font-weight:800; }
        .subtitle { font-size:12px; color:var(--muted); }
        .billno { font-size:13px; color:var(--muted); margin-top:6px; font-weight:700 }
        .actions { display:flex; align-items:center; gap:10px; }
        .btn, .btn-ghost, .btn-danger { border-radius:10px; padding:10px 14px; font-weight:600; cursor:pointer; border:1px solid transparent; }
        .btn { background:var(--btn); color:var(--btn-contrast); }
        .btn-ghost { background:transparent; color:var(--text); border:1px solid var(--border); }
        .btn-danger { background:var(--danger); color:#fff; }
        .panel { background:var(--panel); border:1px solid var(--border); border-radius:14px; padding:14px; box-shadow:var(--shadow); margin-bottom:14px; }
        .grid-3 { display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; }
        .grid-2 { display:grid; grid-template-columns: repeat(2, 1fr); gap:10px; }
        .row { display:flex; flex-direction:column; gap:6px; }
        .row label { font-size:12px; color:var(--muted); }
        .row input, .row select, .row textarea { height:40px; border:1px solid #d1d5db; border-radius:10px; padding:0 12px; outline: none; }
        .remarks-textarea { height:180px; }
        .table-wrap { background:var(--panel); border:1px solid var(--border); border-radius:14px; overflow:hidden; }
        table { width:100%; border-collapse:collapse; table-layout: fixed; }
        th, td { border:1px solid var(--border); padding:8px; }
        /* column width consistency: make description col (2) wide and others fixed */
        .table-wrap th:nth-child(1), .table-wrap td:nth-child(1) { width: 120px; }
        .table-wrap th:nth-child(2), .table-wrap td:nth-child(2) { width: 50%; }
        .table-wrap th:nth-child(3), .table-wrap td:nth-child(3) { width: 120px; }
        .table-wrap th:nth-child(4), .table-wrap td:nth-child(4) { width: 80px; }
        .table-wrap th:nth-child(5), .table-wrap td:nth-child(5) { width: 120px; }
        .table-wrap th:nth-child(6), .table-wrap td:nth-child(6) { width: 100px; }
        thead th { background:#f8fafc; font-weight:700; }
        /* Uniform table styling for all panels */
        .table-wrap table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        .table-wrap th, .table-wrap td { border: 1px solid var(--border); padding: 8px; text-align: left; vertical-align: top; }
        .table-wrap th { background: #f8fafc; font-weight: 700; font-size: 12px; color: var(--text); }
        .table-wrap td { font-size: 12px; color: var(--text); }
        .table-wrap input { border: 1px solid #d1d5db; border-radius: 8px; padding: 6px 8px; background: var(--bg); width:100%; box-sizing:border-box; font-size: 12px; outline: none; }
        .table-wrap input[type="number"] { text-align: right; }
        .table-wrap input:focus { outline: none; box-shadow: none; }
        .table-wrap tfoot td { font-weight: 600; font-size: 12px; background: #f1f5f9; }
        /* Uniform table styling for all panels */
        .spares-table th:nth-child(1), .spares-table td:nth-child(1) { width: 60px; }
        .spares-table th:nth-child(2), .spares-table td:nth-child(2) { width: 45%; }
        .spares-table th:nth-child(3), .spares-table td:nth-child(3) { width: 80px; }
        .spares-table th:nth-child(4), .spares-table td:nth-child(4) { width: 60px; }
        .spares-table th:nth-child(5), .spares-table td:nth-child(5) { width: 100px; }
        .spares-table th:nth-child(6), .spares-table td:nth-child(6) { width: 80px; }
        
        .labors-table th:nth-child(1), .labors-table td:nth-child(1) { width: 60px; }
        .labors-table th:nth-child(2), .labors-table td:nth-child(2) { width: 65%; }
        .labors-table th:nth-child(3), .labors-table td:nth-child(3) { width: 100px; }
        .labors-table th:nth-child(4), .labors-table td:nth-child(4) { width: 80px; }
        
        .advance-history-table th:nth-child(1), .advance-history-table td:nth-child(1) { width: 100px; }
        .advance-history-table th:nth-child(2), .advance-history-table td:nth-child(2) { width: 60%; }
        .advance-history-table th:nth-child(3), .advance-history-table td:nth-child(3) { width: 120px; }
        @media (max-width:900px) { .grid-3 { grid-template-columns: 1fr; } }
      `;
      document.head.appendChild(s);
    }
  }, []);

  // main form state
  const [form, setForm] = useState({
    billcopyno: "",
    date: "",
    customername: "",
    mobileno: "",
    email: "",
    regno: "",
    vehiclemodel: "",
    brand: "",
    fueltype: "",
    kilometers: "",
    complaint: "",
    jobcardno: "",
    address: "",
    remarks: "",
    spares: renumber([makeSpare()]),
    labors: renumber([makeLabor()]),
    grandtotal: 0,
    advancepaid: 0,
    balance: 0
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [advanceHistory, setAdvanceHistory] = useState([]);

  // Totals
  const totals = useMemo(() => {
    const sparesTotal = form.spares.reduce(
      (sum, s) => sum + (Number(s.amount) || 0) * (Number(s.qty) || 1),
      0
    );
    const laborsTotal = form.labors.reduce(
      (sum, l) => sum + (Number(l.amount) || 0),
      0
    );
    return {
      spares: sparesTotal,
      labors: laborsTotal,
      grand: sparesTotal + laborsTotal
    };
  }, [form.spares, form.labors]);

  // Update grandtotal/balance automatically
  useEffect(() => {
    setForm(f => ({
      ...f,
      grandtotal: totals.grand,
      balance: Math.max(0, totals.grand - Number(f.advancepaid || 0))
    }));
    // eslint-disable-next-line
  }, [totals.spares, totals.labors, totals.grand, form.advancepaid]);

  // Field handlers
  const onField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const onSpare = (i, k, v) => setForm(f => {
    const next = [...f.spares];
    // Calculate row total with updated values
    const updatedAmount = k === 'amount' ? v : next[i].amount;
    const updatedQty = k === 'qty' ? v : next[i].qty;
    const amountNum = Number(updatedAmount) || 0;
    const qtyNum = Number(updatedQty) || 1;
    const newRowTotal = amountNum * qtyNum;
    
    next[i] = { 
      ...next[i], 
      [k]: v, 
      rowtotal: newRowTotal
    };
    
    return { ...f, spares: renumber(next) };
  });

  const onLabor = (i, k, v) => setForm(f => {
    const next = [...f.labors];
    next[i] = { ...next[i], [k]: v };
    return { ...f, labors: renumber(next) };
  });

  const addSpareRow = () => setForm(f => ({ ...f, spares: renumber([...f.spares, makeSpare()]) }));
  const addLaborRow = () => setForm(f => ({ ...f, labors: renumber([...f.labors, makeLabor()]) }));
  const removeSpare = i => setForm(f => ({ ...f, spares: renumber(f.spares.filter((_, idx) => idx !== i)) }));
  const removeLabor = i => setForm(f => ({ ...f, labors: renumber(f.labors.filter((_, idx) => idx !== i)) }));

  // Load/Edit BillCopy
  useEffect(() => {
    const loadJobcard = async () => {
      try {
        const res = await axios.get(`${API}/jobcard/list`);
        const jobcards = res.data?.data || [];
        const job = jobcards.find(j => j.jobcardno === form.jobcardno);
        if (job) {
          setForm(f => ({
            ...f,
            customername: job.customername || '',
            mobileno: job.mobileno || '',
            email: job.emailid || '',
            regno: job.regno || '',
            vehiclemodel: job.vehiclemodel || '',
            brand: job.brand || '',
            fueltype: job.fueltype || '',
            address: job.address || '',
            kilometers: job.kilometers || '',
            complaint: job.complaint || '',
          }));
        }
        const bsRes = await axios.get(`${API}/bodyshop/list`);
        const bodyshops = bsRes.data?.data || [];
        const advance = bodyshops.reduce((sum, bs) => {
          if (bs.entries) {
            bs.entries.forEach(e => {
              if ((e.jobcardNo || '').toLowerCase() === form.jobcardno.toLowerCase()) {
                sum += Number(e.amount || 0);
              }
            });
          }
          return sum;
        }, 0);
        setForm(f => ({ ...f, advancepaid: advance }));

        // Fetch advance history
        const history = [];
        bodyshops.forEach(bs => {
          if (bs.entries) {
            bs.entries.forEach(e => {
              if ((e.jobcardNo || '').toLowerCase() === form.jobcardno.toLowerCase()) {
                history.push({
                  date: bs.date ? new Date(bs.date).toLocaleDateString('en-IN') : '',
                  modeOfPayment: e.modeOfPayment || '',
                  amount: Number(e.amount || 0)
                });
              }
            });
          }
        });
        setAdvanceHistory(history);
      } catch (e) {
        console.error(e);
      }
    };
    loadJobcard();
  }, [form.jobcardno, form.customername]);
  useEffect(() => {
    if (!isCreate) {
      setLoading(true);
      axios.get(`${API}/billcopy/${id}`)
        .then(res => {
          const d = res.data?.data || {};
          const sparesDB = Array.isArray(d?.spares) && d.spares.length
            ? d.spares.map(s => ({ 
                id: makeId(), 
                description: s.description || "", 
                qty: s.qty ?? 1, 
                amount: s.amount ?? "", 
                rowtotal: (Number(s.amount ?? 0) || 0) * (Number(s.qty ?? 1) || 1)
              }))
            : [makeSpare()];
          const laborsDB = Array.isArray(d?.labors) && d.labors.length
            ? d.labors.map(l => ({ id: makeId(), description: l.description || "", amount: l.amount ?? "" }))
            : [makeLabor()];
          setForm(f => ({
            ...f,
            ...d,
            spares: renumber(sparesDB),
            labors: renumber(laborsDB)
          }));
        })
        .catch(e => setErr(e.response?.data?.message || "Load failed"))
        .finally(() => setLoading(false));
    }
    // eslint-disable-next-line
  }, [isCreate, id, API]);

  // Validation
  const validate = () => {
    if (!form.date) return "Date is required";
    if (!form.customername) return "Customer Name is required";
    if (!form.mobileno) return "Mobile No is required";
    if (!form.regno) return "Reg No is required";
    if (!form.vehiclemodel) return "Vehicle Model is required";
    if (!form.brand) return "Brand is required";
    if (!form.fueltype) return "Fuel Type is required";
    return null;
  };

  // Save
  const onSave = async () => {
    setSaving(true); setErr(""); setMsg("");
    try {
      const error = validate();
      if (error) { setErr(error); setSaving(false); return; }

      // Auto S.No and rowtotal for spares, labors
      const payload = {
        ...form,
        spares: renumber((form.spares || []).map(s => ({
          description: String(s.description || "").trim(),
          qty: Number(s.qty || 1),
          amount: Number(s.amount || 0),
          rowtotal: (Number(s.amount) || 0) * (Number(s.qty) || 1)
        }))),
        labors: renumber((form.labors || []).map(l => ({
          description: String(l.description || "").trim(),
          amount: Number(l.amount || 0)
        })))
      };

      if (isCreate) {
        const res = await axios.post(`${API}/billcopy/create`, payload);
        setMsg("Created!");
        const { data } = res.data;
        if (data?._id) navigate(`/billcopy/${data._id}`, { replace: true });
      } else {
        await axios.put(`${API}/billcopy/update/${id}`, payload);
        setMsg("Saved!");
      }
    } catch (e) {
      setErr(e?.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // Delete
  const onDelete = async () => {
    if (isCreate) { navigate("/billcopyhome"); return; }
    if (!window.confirm("Delete this bill copy?")) return;
    try {
      await axios.delete(`${API}/billcopy/delete/${id}`);
      navigate("/billcopyhome", { replace: true });
    } catch (e) {
      setErr(e?.response?.data?.message || "Delete failed");
    }
  };

  // Download PDF
  const onDownloadPdf = async () => {
    try {
      const jspdfNs = await ensureJsPdf();
      const jsPDF = (jspdfNs && jspdfNs.jsPDF) ? jspdfNs.jsPDF : (typeof jspdfNs === 'function' ? jspdfNs : (window && window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : null));
      if (!jsPDF) throw new Error('jsPDF not available');
      
      const doc = new jsPDF("p", "pt", "a4");
      
      // Try to fetch logo and convert to data URL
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
      
      buildBillCopyPdf(doc, form, totals, advanceHistory, logoData);
      const fname = `BillCopy-${form.billcopyno || "BC"}-${form.regno || ""}.pdf`.replace(/\s+/g, "_");
      doc.save(fname);
    } catch (error) {
      console.error("PDF download failed:", error);
      alert("PDF download failed. Please try again.");
    }
  };

  // Print PDF
  const onPrintPdf = async () => {
    try {
      const jspdfNs = await ensureJsPdf();
      const jsPDF = (jspdfNs && jspdfNs.jsPDF) ? jspdfNs.jsPDF : (typeof jspdfNs === 'function' ? jspdfNs : (window && window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : null));
      if (!jsPDF) throw new Error('jsPDF not available');
      
      const doc = new jsPDF("p", "pt", "a4");
      
      // Try to fetch logo and convert to data URL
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
      
      buildBillCopyPdf(doc, form, totals, advanceHistory, logoData);
      doc.autoPrint();
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);
      const w = window.open(url, "_blank");
      setTimeout(() => w && w.focus(), 300);
    } catch (error) {
      console.error("PDF print failed:", error);
      alert("PDF print failed. Please try again.");
    }
  };

  // MAIN RENDER
  return (
    <div className="billcopy-page">
      <div className="topbar">
        <div className="brand">
          <img src={assets.logo} alt="JRR Automobiles" className="logo" draggable={false} />
          <div>
            <div className="company">JRR Automobiles</div>
            <div className="subtitle">{isCreate ? "New Bill Copy" : "Edit Bill Copy"}</div>
          </div>
        </div>
        <div className="actions">
          <button className="btn-ghost" onClick={() => navigate("/billcopyhome")}>← Back</button> 
          <button className="btn" onClick={() => generateHtmlPdf(form, totals, advanceHistory, true)}>Download PDF</button>
          <button className="btn" onClick={() => generateHtmlPdf(form, totals, advanceHistory, false)}>Print PDF</button>
          <button className="btn" onClick={onSave} disabled={saving}>{saving ? "Saving..." : "Save"}</button>
          <button className="btn-danger" onClick={onDelete}>{isCreate ? "Cancel" : "Delete"}</button>
        </div>
      </div>
      {err && <div className="panel" style={{ color: "#ef4444" }}>{err}</div>}
      {msg && <div className="panel" style={{ color: "#16a34a" }}>{msg}</div>}
      <div className="panel">
        <div className="grid-3">
          <div className="row">
            <label>Date</label>
            <input type="date" value={form.date} onChange={e => onField("date", e.target.value)} />
          </div>
          <div className="row">
            <label>Customer Name</label>
            <input  value={form.customername} onChange={e => onField("customername", e.target.value)} />
          </div>
          <div className="row">
            <label>Mobile No</label>
            <input  value={form.mobileno} onChange={e => onField("mobileno", e.target.value)} />
          </div>
        </div>

        <div className="grid-3" style={{ marginTop: 10 }}>
          <div className="row">
            <label>Email</label>
            <input  value={form.email} onChange={e => onField("email", e.target.value)} />
          </div>
          <div className="row">
            <label>Reg No</label>
            <input  value={form.regno} onChange={e => onField("regno", e.target.value)} />
          </div>
          <div className="row">
            <label>Vehicle Model</label>
            <input  value={form.vehiclemodel} onChange={e => onField("vehiclemodel", e.target.value)} />
          </div>
        </div>

        <div className="grid-3" style={{ marginTop: 10 }}>
          <div className="row">
            <label>Brand</label>
            <input  value={form.brand} onChange={e => onField("brand", e.target.value)} />
          </div>
          <div className="row">
            <label>Fuel Type</label>
            <select value={form.fueltype} onChange={e => onField("fueltype", e.target.value)}>
              <option value="">Select</option>
              <option value="petrol">Petrol</option>
              <option value="diesel">Diesel</option>
              <option value="ev">EV</option>
            </select>
          </div>
          <div className="row">
            <label>Jobcard No</label>
            <input  value={form.jobcardno} onChange={e => onField("jobcardno", e.target.value)} />
          </div>
        </div>

        <div className="panel grid-2" style={{ marginTop: 10 }}>
          <div className="row">
            <label>Complaint</label>
            <input value={form.complaint} onChange={e => onField("complaint", e.target.value)} />
          </div>
          <div className="row billcopy-address">
            <label>Address</label>
            <input value={form.address} onChange={e => onField("address", e.target.value)} />
          </div>
        </div>

        <div className="panel grid-2" style={{ marginTop: 10 }}>
          <div className="row">
            <label>Kilometers</label>
            <input type="number"  value={form.kilometers} onChange={e => onField("kilometers", e.target.value)} />
          </div>
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <label>Remarks</label>
          <textarea  className="remarks-textarea" value={form.remarks} onChange={e => onField("remarks", e.target.value)} />
        </div>
      </div>

      {/* Spares Table */}
      <div className="panel">
        <label>Spares</label>
        <div className="table-wrap">
          <table className="spares-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Qty</th>
                <th>Row Total</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {form.spares.map((s, i) => (
                <tr key={s.id || i}>
                  <td>{s.sno}</td>
                  <td><input  value={s.description} onChange={e => onSpare(i, "description", e.target.value)} /></td>
                  <td><input type="number"  value={s.amount} min="0" onChange={e => onSpare(i, "amount", e.target.value)} /></td>
                  <td><input type="number"  value={s.qty} min="1" onChange={e => onSpare(i, "qty", e.target.value)} /></td>
                  <td><input value={Number(s.rowtotal).toLocaleString("en-IN")} readOnly /></td>
                  <td><button className="btn-ghost" onClick={() => removeSpare(i)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td colSpan={5}>{Number(totals.spares).toLocaleString("en-IN")}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <button className="btn-ghost" onClick={addSpareRow} style={{ marginTop: 8 }}>+ Add Spare</button>
      </div>

      {/* Labors Table */}
      <div className="panel">
        <label>Labors</label>
        <div className="table-wrap">
          <table className="labors-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {form.labors.map((l, i) => (
                <tr key={l.id || i}>
                  <td>{l.sno}</td>
                  <td><input  value={l.description} onChange={e => onLabor(i, "description", e.target.value)} /></td>
                  <td><input type="number"  value={l.amount} min="0" onChange={e => onLabor(i, "amount", e.target.value)} /></td>
                  <td><button className="btn-ghost" onClick={() => removeLabor(i)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td colSpan={3}>{Number(totals.labors).toLocaleString("en-IN")}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <button className="btn-ghost" onClick={addLaborRow} style={{ marginTop: 8 }}>+ Add Labor</button>
      </div>

      {/* Advance History Table */}
      <div className="panel">
        <label>Advance History</label>
        <div className="table-wrap">
          <table className="advance-history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Mode of Payment</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {advanceHistory.length > 0 ? (
                advanceHistory.map((advance, index) => (
                  <tr key={index}>
                    <td>{advance.date}</td>
                    <td>{advance.modeOfPayment}</td>
                    <td style={{ textAlign: "right" }}>{Number(advance.amount).toLocaleString("en-IN")}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} style={{ textAlign: "center", fontStyle: "italic", color: "var(--muted)" }}>
                    No advance history found
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2} style={{ textAlign: "right", fontWeight: "600" }}>Total:</td>
                <td style={{ textAlign: "right", fontWeight: "600" }}>{Number(advanceHistory.reduce((sum, item) => sum + item.amount, 0)).toLocaleString("en-IN")}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Financial summary */}
      <div className="panel grid-3">
        <div className="row">
          <label>Grand Total</label>
          <input value={Number(totals.grand).toLocaleString("en-IN")} readOnly />
        </div>
        <div className="row">
          <label>Advance Paid</label>
          <input type="number"  value={form.advancepaid} min="0" onChange={e => onField("advancepaid", e.target.value)} />
        </div>
        <div className="row">
          <label>Balance</label>
          <input value={Number(form.balance).toLocaleString("en-IN")} readOnly />
        </div>
      </div>
    </div>
  );
}
