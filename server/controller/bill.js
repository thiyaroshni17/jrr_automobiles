// controllers/billCopyController.js
const BillCopy = require("../models/bill.js");
const BodyShopDay = require("../models/collectionBS.js"); // Based on your bodyshop collection

// Helper: auto billcopy number generator
async function generateBillCopyNo() {
  const latest = await BillCopy.findOne().sort({ createdAt: -1 });
  let nextNum = 1;
  if (latest && latest.billcopyno) {
    const lastNum = parseInt((latest.billcopyno || "").split("BC").pop(), 10);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }
  const number = "JRR-2025-BC" + String(nextNum).padStart(5, "0");
  return number;
}

// Create BillCopy
exports.createBillCopy = async (req, res) => {
  try {
    const { jobcardno } = req.body;
    // Fetch advance paid from bodyshop by jobcardno
    let advancePaid = 0;
    if (jobcardno) {
      // Find entry from bodyshop database
      const dayDocs = await BodyShopDay.find({ "entries.jobcardNo": jobcardno });
      if (dayDocs.length > 0) {
        // Calculate total advance from all matching entries
        dayDocs.forEach(dayDoc => {
          dayDoc.entries.forEach(entry => {
            if (entry.jobcardNo === jobcardno) {
              advancePaid += Number(entry.amount || 0);
            }
          });
        });
      }
    }
    const billcopyno = await generateBillCopyNo();
    const billCopy = new BillCopy({
      ...req.body,
      billcopyno,
      advancepaid: advancePaid
    });
    await billCopy.save();
    res.status(201).json({ success: true, data: billCopy });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// List, GetById, Update, Delete (optional)
exports.listBillCopies = async (req, res) => {
  const docs = await BillCopy.find().sort({ createdAt: -1 });
  res.json({ success: true, data: docs });
};

exports.getBillCopyById = async (req, res) => {
  const doc = await BillCopy.findById(req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: "Not found" });
  res.json({ success: true, data: doc });
};

// Update BillCopy
exports.updateBillCopy = async (req, res) => {
  try {
    const doc = await BillCopy.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: doc });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// Delete BillCopy
exports.deleteBillCopy = async (req, res) => {
  try {
    const doc = await BillCopy.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, message: "Deleted successfully" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
