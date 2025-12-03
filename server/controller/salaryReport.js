// controller/salaryReport.js
const Attendance = require("../models/Attendance");
const Advance = require("../models/Advance");
const Staff = require("../models/Staff");

exports.getMonthlySalaryReport = async (req, res) => {
  try {
    const { year, month } = req.query; // month: 1-12
    if (!year || !month) {
      return res.status(400).json({ message: "Year and month are required" });
    }

    const y = parseInt(year, 10);
    const m = parseInt(month, 10) - 1; // JS month 0-11

    const startDate = new Date(Date.UTC(y, m, 1));
    const endDate = new Date(Date.UTC(y, m + 1, 1));

    console.log("Salary report query:", { year: y, month: m + 1, startDate, endDate });

    // Active staff only
    const staffs = await Staff.find({ status: "active" })
      .select("_id staffId name role salary dayWages")
      .lean();

    console.log("Found active staff:", staffs.length);

    if (!staffs.length) {
      return res.json({ data: [], year: y, month: m + 1 });
    }

    const staffIds = staffs.map((s) => s._id);

    // Attendance in that month
    const attendances = await Attendance.find({
      staffId: { $in: staffIds },
      date: { $gte: startDate, $lt: endDate },
    })
      .select("staffId status")
      .lean();

    console.log("Found attendances:", attendances.length);

    // Advances in that month
    const advances = await Advance.find({
      staffId: { $in: staffIds },
      date: { $gte: startDate, $lt: endDate },
    })
      .select("staffId date amount reason")
      .sort({ date: 1 })
      .lean();

    console.log("Found advances:", advances.length);

    // Aggregate attendance
    const attMap = new Map();
    for (const att of attendances) {
      const key = att.staffId.toString();
      if (!attMap.has(key)) {
        attMap.set(key, { present: 0, halfDay: 0, absent: 0, onLeave: 0 });
      }
      const obj = attMap.get(key);
      if (att.status === "Present") obj.present += 1;
      else if (att.status === "Half Day") obj.halfDay += 1;
      else if (att.status === "Absent") obj.absent += 1;
      else if (att.status === "On Leave") obj.onLeave += 1;
    }

    console.log("Attendance map size:", attMap.size);
    console.log("Attendance map contents:", Array.from(attMap.entries()).slice(0, 5));

    // Aggregate advances
    const advMap = new Map();
    for (const adv of advances) {
      const key = adv.staffId.toString();
      if (!advMap.has(key)) {
        advMap.set(key, { total: 0, list: [] });
      }
      const obj = advMap.get(key);
      obj.total += adv.amount;
      obj.list.push(adv);
    }

    console.log("Advances map size:", advMap.size);
    console.log("Advances map contents:", Array.from(advMap.entries()).slice(0, 5));

    const data = staffs.map((s) => {
      const key = s._id.toString();
      const att = attMap.get(key) || {
        present: 0,
        halfDay: 0,
        absent: 0,
        onLeave: 0,
      };
      const adv = advMap.get(key) || { total: 0, list: [] };

      console.log(`Processing staff ${s.name}:`, {
        salary: s.salary,
        dayWages: s.dayWages,
        attendance: att,
        advances: adv.total
      });

      const monthlySalary = s.salary || 0; // for salaried staff
      const perDayWage = s.dayWages || 0;

      let grossPay = 0;
      let perDayRate = 0;

      if (monthlySalary > 0) {
        // For monthly salaried staff: full salary if present >= 26 days, else prorated
        const totalDaysInMonth = new Date(y, m + 1, 0).getDate();
        const daysPresentEquivalent = att.present + att.halfDay * 0.5;
        const workingDays = Math.max(1, daysPresentEquivalent); // Avoid division by zero
        
        // Calculate prorated salary based on attendance
        grossPay = (monthlySalary / totalDaysInMonth) * workingDays;
        perDayRate = monthlySalary / totalDaysInMonth;
      } else if (perDayWage > 0) {
        // For daily wage staff: calculate based on actual days worked
        const daysPresentEquivalent = att.present + att.halfDay * 0.5;
        grossPay = perDayWage * daysPresentEquivalent;
        perDayRate = perDayWage;
      }

      const balance = grossPay - adv.total;

      console.log(`Staff ${s.name} final calculation:`, {
        grossPay: Math.round(grossPay),
        advances: adv.total,
        balance: Math.round(balance)
      });

      return {
        staffMongoId: s._id,
        staffId: s.staffId,
        name: s.name,
        role: s.role,
        presentDays: att.present,
        absentDays: att.absent,
        halfDays: att.halfDay,
        onLeaveDays: att.onLeave,
        perDayRate,
        grossPay: Math.round(grossPay),
        totalAdvance: adv.total,
        balance: Math.round(balance),
        advances: adv.list,
      };
    });

    console.log("Monthly report final response:", {
      year: y,
      month: m + 1,
      dataCount: data.length
    });

    res.json({
      year: y,
      month: m + 1,
      data,
    });
  } catch (err) {
    console.error("Salary report error:", err);
    res.status(500).json({ message: err.message });
  }
};

// Year-wise revenue and expenditure report
exports.getYearlyRevenueExpenditureReport = async (req, res) => {
  try {
    const { year } = req.query;
    if (!year) {
      return res.status(400).json({ message: "Year is required" });
    }

    const y = parseInt(year, 10);
    const startDate = new Date(Date.UTC(y, 0, 1)); // January 1st
    const endDate = new Date(Date.UTC(y + 1, 0, 1)); // January 1st next year

    console.log("Yearly report query:", { year: y, startDate, endDate });

    // Get all staff (active and inactive) who were employed during the year
    const staffs = await Staff.find({
      $or: [
        { status: "active" },
        { 
          status: { $in: ["inactive", "terminated"] },
          leavingDate: { $gte: startDate }
        }
      ]
    })
    .select("_id staffId name role salary dayWages status joiningDate leavingDate")
    .lean();

    console.log("Found staff for year:", staffs.length);

    if (!staffs.length) {
      return res.json({ 
        year: y, 
        monthlyData: [], 
        totalExpenditure: 0,
        totalRevenue: 0,
        profit: 0
      });
    }

    // Get all attendance records for the year
    const attendances = await Attendance.find({
      staffId: { $in: staffs.map(s => s._id) },
      date: { $gte: startDate, $lt: endDate }
    })
    .select("staffId date status")
    .lean();

    console.log("Found attendances for year:", attendances.length);

    // Get all advances for the year
    const advances = await Advance.find({
      staffId: { $in: staffs.map(s => s._id) },
      date: { $gte: startDate, $lt: endDate }
    })
    .select("staffId date amount reason")
    .lean();

    console.log("Found advances for year:", advances.length);

    // Group attendance by month and staff
    const monthlyAttendance = {};
    const monthlyAdvances = {};

    for (let month = 0; month < 12; month++) {
      monthlyAttendance[month] = {};
      monthlyAdvances[month] = {};
    }

    // Process attendance
    for (const att of attendances) {
      const date = new Date(att.date);
      const month = date.getUTCMonth(); // 0-11
      const staffId = att.staffId.toString();
      
      if (!monthlyAttendance[month][staffId]) {
        monthlyAttendance[month][staffId] = { present: 0, halfDay: 0, absent: 0, onLeave: 0 };
      }
      
      const obj = monthlyAttendance[month][staffId];
      if (att.status === "Present") obj.present += 1;
      else if (att.status === "Half Day") obj.halfDay += 1;
      else if (att.status === "Absent") obj.absent += 1;
      else if (att.status === "On Leave") obj.onLeave += 1;
    }

    // Process advances
    for (const adv of advances) {
      const date = new Date(adv.date);
      const month = date.getUTCMonth(); // 0-11
      const staffId = adv.staffId.toString();
      
      if (!monthlyAdvances[month][staffId]) {
        monthlyAdvances[month][staffId] = { total: 0, list: [] };
      }
      
      const obj = monthlyAdvances[month][staffId];
      obj.total += adv.amount;
      obj.list.push(adv);
    }

    // Calculate monthly expenditure
    const monthlyData = [];
    let totalExpenditure = 0;

    console.log("Starting monthly data calculation for year:", y);
    console.log("Total staff found:", staffs.length);

    for (let month = 0; month < 12; month++) {
      const monthStaffs = staffs.filter(s => {
        const joiningDate = s.joiningDate ? new Date(s.joiningDate) : null;
        const leavingDate = s.leavingDate ? new Date(s.leavingDate) : null;
        
        // Check if staff was employed during this month
        const monthStart = new Date(Date.UTC(y, month, 1));
        const monthEnd = new Date(Date.UTC(y, month + 1, 1));
        
        if (joiningDate && joiningDate >= monthEnd) return false; // Joined after this month
        if (leavingDate && leavingDate < monthStart) return false; // Left before this month
        
        return true;
      });

      console.log(`Month ${month + 1}: ${monthStaffs.length} staff employed`);

      let monthExpenditure = 0;

      for (const s of monthStaffs) {
        const staffId = s._id.toString();
        const att = monthlyAttendance[month][staffId] || { present: 0, halfDay: 0, absent: 0, onLeave: 0 };
        const adv = monthlyAdvances[month][staffId] || { total: 0, list: [] };

        console.log(`Staff ${s.name}: attendance=${JSON.stringify(att)}, advances=${adv.total}`);

        const monthlySalary = s.salary || 0;
        const perDayWage = s.dayWages || 0;

        let grossPay = 0;

        if (monthlySalary > 0) {
          // For monthly salaried staff
          const totalDaysInMonth = new Date(y, month + 1, 0).getDate();
          const daysPresentEquivalent = att.present + att.halfDay * 0.5;
          const workingDays = Math.max(1, daysPresentEquivalent);
          
          grossPay = (monthlySalary / totalDaysInMonth) * workingDays;
        } else if (perDayWage > 0) {
          // For daily wage staff
          const daysPresentEquivalent = att.present + att.halfDay * 0.5;
          grossPay = perDayWage * daysPresentEquivalent;
        }

        console.log(`Staff ${s.name}: grossPay=${grossPay}, advance=${adv.total}`);

        monthExpenditure += grossPay + adv.total;
      }

      console.log(`Month ${month + 1}: total expenditure=${monthExpenditure}`);

      monthlyData.push({
        month: month + 1,
        monthName: new Date(y, month, 1).toLocaleString('default', { month: 'long' }),
        expenditure: Math.round(monthExpenditure),
        staffDetails: monthStaffs.map(s => ({
          staffId: s.staffId,
          name: s.name,
          role: s.role,
          salary: s.salary,
          dayWages: s.dayWages
        }))
      });

      totalExpenditure += monthExpenditure;
    }

    console.log("Total expenditure for year:", totalExpenditure);

    // For now, revenue is set to 0 (would need jobcard/bill data to calculate actual revenue)
    const totalRevenue = 0;
    const profit = totalRevenue - totalExpenditure;

    console.log("Final response:", {
      year: y,
      monthlyDataCount: monthlyData.length,
      totalExpenditure: Math.round(totalExpenditure),
      totalRevenue,
      profit: Math.round(profit)
    });

    res.json({
      year: y,
      monthlyData,
      totalExpenditure: Math.round(totalExpenditure),
      totalRevenue,
      profit: Math.round(profit)
    });
  } catch (err) {
    console.error("Yearly revenue expenditure report error:", err);
    res.status(500).json({ message: err.message });
  }
};
