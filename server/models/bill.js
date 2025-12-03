// models/BillCopy.js
const mongoose = require("mongoose");

// Spares subdocument
const spareSchema = new mongoose.Schema({
  sno: { type: Number },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1 },
  rowtotal: { type: Number, required: true, min: 0 }
});

// Labors subdocument
const laborSchema = new mongoose.Schema({
  sno: { type: Number },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 }
});

// BillCopy main schema
const billCopySchema = new mongoose.Schema({
  billcopyno: { type: String, required: true, unique: true },
  date: { type: String, required: true },
  customername: { type: String, required: true, trim: true },
  mobileno: { type: String, required: true, trim: true },
  email: { type: String, trim: true },
  regno: { type: String, trim: true },
  vehiclemodel: { type: String, trim: true },
  brand: { type: String, trim: true },
  fueltype: { type: String, enum: ["petrol", "diesel", "ev"], required: true },
  kilometers: { type: Number },
  complaint: { type: String, trim: true },
  jobcardno: { type: String, required: true, trim: true },
  address: { type: String, trim: true },
  remarks: { type: String, trim: true },
  spares: [spareSchema],
  labors: [laborSchema],
  grandtotal: { type: Number, required: true, min: 0 },
  advancepaid: { type: Number, default: 0 },
  balance: { type: Number, required: true, min: 0 }
}, { timestamps: true });

// S.No auto calculation for spares/labors
billCopySchema.pre("validate", function (next) {
  if (Array.isArray(this.spares)) {
    this.spares.forEach((sp, i) => { sp.sno = i + 1; sp.rowtotal = (sp.amount || 0) * (sp.qty || 0); });
  }
  if (Array.isArray(this.labors)) {
    this.labors.forEach((lb, i) => { lb.sno = i + 1; });
  }
  next();
});

module.exports = mongoose.model("BillCopy", billCopySchema);
