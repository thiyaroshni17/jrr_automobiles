const Jobcard = require('../models/jobcard');
const BodyShop = require('../models/collectionBS'); // bodyShopDay

// Calculate advancePaid from bodyshop
const getAdvancePaid = async (jobcardno) => {
  let total = 0;
  if (!jobcardno) return 0;
  const allDays = await BodyShop.find({});
  for (const day of allDays) {
    for (const entry of (day.entries || [])) {
      if ((entry.jobcardNo || '').toLowerCase() === jobcardno.toLowerCase()) {
        total += Number(entry.amount || 0);
      }
    }
  }
  return total;
};

exports.createJobcard = async (req, res) => {
  try {
    const body = req.body || {};
    let doc = new Jobcard(body);

    // Calculate totals; advancePaid is manual from frontend
    let grandtotal = 0;
    for (const job of doc.jobs) grandtotal += job.rowtotal || 0;
    const advancepaid = Number(req.body.advancepaid || 0);
    const balance = Math.max(grandtotal - advancepaid, 0);

    doc.grandtotal = grandtotal;
    doc.advancepaid = advancepaid;
    doc.balance = balance;

    await doc.save();

    res.status(201).json({ success: true, data: doc });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};

exports.listJobcards = async (req, res) => {
  try {
    console.log("Listing jobcards...");
    const docs = await Jobcard.find().sort({ createdAt: -1 });
    console.log("Found jobcards:", docs.length);
    res.json({ success: true, data: docs });
  } catch (e) {
    console.error("Error listing jobcards:", e);
    res.status(400).json({ success: false, message: e.message });
  }
};

exports.getJobcardById = async (req, res) => {
  try {
    const doc = await Jobcard.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: doc });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};

exports.updateJobcard = async (req, res) => {
  try {
    const body = req.body || {};
    let doc = await Jobcard.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Not found' });

    // Update fields
    Object.assign(doc, body);
    // Recalculate totals; advancePaid is manual from frontend
    let grandtotal = 0;
    for (const job of doc.jobs) grandtotal += Number(job.rowtotal || 0);
    const advancepaid = Number(body.advancepaid || 0);
    const balance = Math.max(grandtotal - advancepaid, 0);
    doc.grandtotal = grandtotal;
    doc.advancepaid = advancepaid;
    doc.balance = balance;

    await doc.save();
    res.json({ success: true, data: doc });

  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};

exports.deleteJobcard = async (req, res) => {
  try {
    const doc = await Jobcard.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: doc });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
