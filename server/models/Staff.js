const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  staffId: {
    type: String,
    unique: true,
    required: true,
  },
  name: { type: String, required: true },
  mobileNo: { type: String, required: true },
  email: { type: String, required: true },
  address: String,
  gender: { type: String, enum: ['male', 'female'], required: true },
  age: Number,
  joiningDate: Date,
  leavingDate: Date,
  role: String,
  workingShift: { type: String, enum: ['full time', 'part time', 'contract'] },
  salary: Number,
  dayWages: Number,
  status: { type: String, enum: ['active', 'inactive', 'terminated'], default: 'active' },
});

// Auto-generate staffId before saving
staffSchema.pre('validate', async function(next) {
  if (!this.staffId) {
    try {
      // Find the highest staffId number
      const lastStaff = await this.constructor.findOne({}, {}, { sort: { staffId: -1 } });
      
      let nextNumber = 1;
      if (lastStaff && lastStaff.staffId) {
        // Extract number from existing staffId like "JRR-STAFF00001"
        const match = lastStaff.staffId.match(/JRR-STAFF(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1]) + 1;
        }
      }
      
      // Generate new staffId with 5-digit padding
      const staffId = `JRR-STAFF${String(nextNumber).padStart(5, '0')}`;
      this.staffId = staffId;
    } catch (error) {
      console.error('Error generating staffId:', error);
      // Fallback to timestamp-based ID
      this.staffId = `JRR-STAFF${Date.now().toString().slice(-5)}`;
    }
  }
  next();
});

const Staff = mongoose.model('Staff', staffSchema);

module.exports = Staff;
