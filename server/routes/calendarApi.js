const express = require('express');
const router = express.Router();
const Staff = require('../models/Staff');
const Attendance = require('../models/Attendance');
const Advance = require('../models/Advance');

// Helper function to get status colors
const getStatusColor = (status) => {
    switch (status) {
        case 'Present': return '#10b981';
        case 'Half Day': return '#f59e0b';
        case 'Absent': return '#ef4444';
        case 'On Leave': return '#8b5cf6';
        default: return '#6b7280';
    }
};

// --- 1. STAFF ROUTES ---

// GET: Fetch all staff
router.get('/staff', async (req, res) => {
  try {
    const staff = await Staff.find();
    res.status(200).json(staff);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Fetch specific staff by staffId
router.get('/staff/:staffId', async (req, res) => {
  try {
    const { staffId } = req.params;
    console.log("🔍 Fetching staff with staffId:", staffId);
    
    const staff = await Staff.findOne({ staffId: staffId });
    
    console.log("📋 Found staff:", staff ? { _id: staff._id, name: staff.name, staffId: staff.staffId } : "Not found");
    
    if (!staff) {
      return res.status(404).json({ message: `Staff member with ID ${staffId} not found` });
    }
    
    res.status(200).json(staff);
  } catch (error) {
    console.error("❌ Error fetching staff:", error);
    res.status(500).json({ message: "Error fetching staff data" });
  }
});

// POST: Add new staff
router.post('/staff', async (req, res) => {
  console.log("📝 Attempting to add staff:", req.body);
  try {
    const { name, role, mobileNo, email, address, gender, age, joiningDate, leavingDate, workingShift, salary, dayWages, status } = req.body;
    
    // Validation
    if (!name || !role) {
        return res.status(400).json({ message: "Name and Role are required" });
    }

    // Database Action
    const newStaff = new Staff({ 
      name, 
      role, 
      mobileNo, 
      email, 
      address, 
      gender, 
      age: age ? Number(age) : undefined,
      joiningDate: joiningDate ? new Date(joiningDate) : undefined,
      leavingDate: leavingDate ? new Date(leavingDate) : undefined,
      workingShift, 
      salary: salary ? Number(salary) : undefined,
      dayWages: dayWages ? Number(dayWages) : undefined,
      status: status || 'active'
    });
    await newStaff.save();
    
    console.log("✅ Staff saved to MongoDB:", newStaff);
    res.status(201).json(newStaff);
  } catch (error) {
    console.error("❌ Database Error:", error.message);
    res.status(500).json({ message: error.message });
  }
});

// PUT: Update existing staff by staffId
router.put('/staff/:staffId', async (req, res) => {
  try {
    const { staffId } = req.params;
    const updateData = req.body;
    
    console.log("📝 Attempting to update staff with ID:", staffId);
    console.log("📝 Update data:", updateData);
    
    // Validation
    if (!updateData.name || !updateData.role) {
        return res.status(400).json({ message: "Name and Role are required" });
    }

    // Update data processing
    const processedData = {
      ...updateData,
      age: updateData.age ? Number(updateData.age) : undefined,
      salary: updateData.salary ? Number(updateData.salary) : undefined,
      dayWages: updateData.dayWages ? Number(updateData.dayWages) : undefined,
      joiningDate: updateData.joiningDate ? new Date(updateData.joiningDate) : undefined,
      leavingDate: updateData.leavingDate ? new Date(updateData.leavingDate) : undefined,
    };

    // Find and update staff
    const updatedStaff = await Staff.findOneAndUpdate(
      { staffId: staffId },
      processedData,
      { new: true, runValidators: true }
    );

    if (!updatedStaff) {
      return res.status(404).json({ message: `Staff member with ID ${staffId} not found` });
    }

    console.log("✅ Staff updated in MongoDB:", updatedStaff);
    res.status(200).json({ message: "Staff updated successfully", staff: updatedStaff });
  } catch (error) {
    console.error("❌ Database Error:", error.message);
    res.status(500).json({ message: error.message });
  }
});

// DELETE: Delete staff by staffId
router.delete('/staff/:staffId', async (req, res) => {
  try {
    const { staffId } = req.params;
    
    console.log("🗑️ Attempting to delete staff with ID:", staffId);
    
    // Find and delete staff
    const deletedStaff = await Staff.findOneAndDelete({ staffId: staffId });
    
    if (!deletedStaff) {
      return res.status(404).json({ message: `Staff member with ID ${staffId} not found` });
    }

    console.log("✅ Staff deleted from MongoDB:", deletedStaff);
    res.status(200).json({ message: "Staff member deleted successfully" });
  } catch (error) {
    console.error("❌ Database Error:", error.message);
    res.status(500).json({ message: error.message });
  }
});

// --- 2. CALENDAR SUMMARY ---
router.get('/summary', async (req, res) => {
  try {
    const { start, end } = req.query;
    const startDate = new Date(start);
    const endDate = new Date(end);

    // Get attendance records with populated staff info
    const attendanceRecords = await Attendance.find({ 
        date: { $gte: startDate, $lte: endDate } 
    }).populate('staffId', 'name role');

    // Transform to calendar events format
    const events = attendanceRecords.map(record => ({
        title: `${record.staffId?.name || 'Unknown'} - ${record.status}`,
        start: new Date(record.date),
        end: new Date(record.date),
        status: record.status,
        staffName: record.staffId?.name || 'Unknown',
        allDay: true,
        backgroundColor: getStatusColor(record.status),
        type: 'attendance'
    }));

    res.status(200).json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- 3. ATTENDANCE & ADVANCES ROUTES ---
router.get('/attendance/by-date', async (req, res) => {
    const { date } = req.query;
    const records = await Attendance.find({ date: new Date(date) }).populate('staffId', 'name role');
    res.json(records);
});

// NEW: Route to get attendance for calendar overview (for specific date range)
router.get('/overview', async (req, res) => {
    try {
        const { start, end } = req.query;
        const startDate = new Date(start);
        const endDate = new Date(end);

        // Get attendance records with populated staff info
        const attendanceRecords = await Attendance.find({ 
            date: { $gte: startDate, $lte: endDate } 
        }).populate('staffId', 'name role');

        // Transform to calendar events format
        const events = attendanceRecords.map(record => ({
            title: `${record.staffId?.name || 'Unknown'} - ${record.status}`,
            start: new Date(record.date),
            end: new Date(record.date),
            status: record.status,
            staffName: record.staffId?.name || 'Unknown',
            allDay: true,
            backgroundColor: getStatusColor(record.status),
            type: 'attendance'
        }));

        res.status(200).json(events);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/attendance', async (req, res) => {
    const { attendance } = req.body;
    const operations = attendance.map(rec => ({
        updateOne: { filter: { staffId: rec.staffId, date: new Date(rec.date) }, update: { $set: { status: rec.status } }, upsert: true }
    }));
    await Attendance.bulkWrite(operations);
    res.json({ message: 'Saved' });
});

router.get('/advances/list', async (req, res) => {
    const { month, year } = req.query;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const advances = await Advance.find({ date: { $gte: startDate, $lte: endDate } }).populate('staffId', 'name');
    res.json(advances);
});

router.post('/advances', async (req, res) => {
    const { staffId, date, amount } = req.body;
    await new Advance({ staffId, date, amount }).save();
    res.json({ message: 'Saved' });
});

module.exports = router;