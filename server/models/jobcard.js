const mongoose = require('mongoose');
const Counter = require('./counter'); // for auto jobcardno

const jobSchema = new mongoose.Schema({
  sno: { type: Number }, // auto in jobs[]
  description: { type: String, trim: true },
  quantity: { type: Number, default: 1 },
  amount: { type: Number, default: 0 },
  rowtotal: { type: Number, default: 0 },
}, { _id: false });

const jobcardSchema = new mongoose.Schema({
  jobcardno: { type: String, unique: true, index: true },
  date: { type: String, required: true }, // e.g. "02-11-2025"
  deliverydate: { type: String }, // optional expected delivery date e.g. "05-11-2025"
  customername: { type: String, required: true },
  mobileno: { type: String, required: true },
  emailid: { type: String },
  regno: { type: String, required: true },
  address: { type: String },
  vehiclemodel: { type: String, required: true },
  brand: { type: String, required: true },
  fueltype: { type: String, enum: ['diesel', 'petrol', 'ev'] },
  kilometers: { type: Number },
  complaint: { type: String, trim: true },
  jobs: { type: [jobSchema], default: [] },
  grandtotal: { type: Number, default: 0 },
  advancepaid: { type: Number, default: 0 },
  balance: { type: Number, default: 0 },
  status: { type: String, required: true, enum: ['pending', 'completed', 'closed'], default: 'pending' },
}, { timestamps: true });

// JobcardNo auto generator (by year)
jobcardSchema.pre('validate', async function (next) {
  if (!this.jobcardno) {
    const year = new Date().getFullYear();
    const doc = await Counter.findByIdAndUpdate(
      `jobcard_${year}`,
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.jobcardno = `JRR-${year}-${String(doc.seq).padStart(5, '0')}`;
  }
  // Recompute jobs sno, rowtotal
  if (Array.isArray(this.jobs)) {
    this.jobs = this.jobs.map((j, idx) => ({
      ...j,
      sno: idx + 1,
      rowtotal: Math.max(Number(j.quantity) * Number(j.amount), 0),
    }));
  }
  // Grandtotal & balance, advancepaid will be set in controller
  next();
});

module.exports = mongoose.model('Jobcard', jobcardSchema);
