const Attendance = require("../models/Attendance");
const Advance = require("../models/Advance");
const Staff = require("../models/Staff");

exports.getAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.params;
    
    // Get all staff (not just active) to check employment periods
    const allStaff = await Staff.find()
      .select("staffId name mobileNo role salary dayWages status joiningDate leavingDate")
      .lean();
    
    // Get existing attendance for this date
    const attendances = await Attendance.find({ date })
      .lean();
    
    // Create a map of attendance by staffId
    const attendanceMap = new Map();
    attendances.forEach(att => {
      attendanceMap.set(att.staffId.toString(), att);
    });
    
    // Combine staff data with attendance and filter by employment period
    const result = allStaff.map(staff => {
      const staffIdStr = staff._id.toString();
      const existingAttendance = attendanceMap.get(staffIdStr);
      
      return {
        ...staff,
        _id: staff._id,
        attendance: existingAttendance ? 
          { status: existingAttendance.status } : 
          { status: "Absent" }
      };
    });

    res.json({ data: result, date });
  } catch (error) {
    console.error("Error in getAttendanceByDate:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.saveAttendance = async (req, res) => {
  try {
    const { date } = req.params;
    const attendances = req.body;
    
    await Promise.all(attendances.map(async (att) => {
      await Attendance.findOneAndUpdate(
        { staffId: att.staffId, date },
        { staffId: att.staffId, date, status: att.status },
        { upsert: true, new: true }
      );
    }));
    
    res.json({ message: "Attendance saved successfully" });
  } catch (error) {
    console.error("Error in saveAttendance:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.getAdvancesByDate = async (req, res) => {
  try {
    const { date } = req.params;
    const advances = await Advance.find({ date })
      .populate("staffId", "staffId name")
      .lean();
    
    const result = advances
      .filter(advance => advance.staffId) // Filter out null staffId
      .map(advance => ({
        staffId: advance.staffId._id.toString(),
        staffName: advance.staffId.name,
        staffIdNumber: advance.staffId.staffId,
        amount: advance.amount,
        reason: advance.reason,
        date: advance.date
      }));

    res.json({ data: result, date });
  } catch (error) {
    console.error("Error in getAdvancesByDate:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.saveAdvance = async (req, res) => {
  try {
    const { staffId, date } = req.body;
    const { amount, reason } = req.body;
    
    await Advance.create({ staffId, date, amount, reason });
    res.json({ message: "Advance saved successfully" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
