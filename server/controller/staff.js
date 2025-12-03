const Staff = require('../models/Staff');

// Add a new staff member
exports.addStaff = async (req, res) => {
  try {
    const staffData = req.body;
    const newStaff = new Staff(staffData);
    await newStaff.save();
    res.status(201).json({ message: 'Staff added successfully', staff: newStaff });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Update staff status or details
exports.updateStaff = async (req, res) => {
  try {
    const staffId = req.params.staffId;
    const updates = req.body;

    const updatedStaff = await Staff.findOneAndUpdate({ staffId }, updates, { new: true });
    if (!updatedStaff) {
      return res.status(404).json({ message: 'Staff not found' });
    }
    res.json({ message: 'Staff updated', staff: updatedStaff });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Get all staff
exports.getAllStaff = async (req, res) => {
  try {
    const staffs = await Staff.find();
    res.json(staffs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get a staff member by staffId
exports.getStaffById = async (req, res) => {
  try {
    const staffId = req.params.staffId;
    const staff = await Staff.findOne({ staffId });
    if (!staff) {
      return res.status(404).json({ message: 'Staff not found' });
    }
    res.json(staff);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.listStaff = async (req, res) => {
  try {
    const { staffId, name, joiningDate, role } = req.query;
    const filter = {};

    if (staffId) filter.staffId = new RegExp(staffId, 'i');
    if (name) filter.name = new RegExp(name, 'i');
    if (joiningDate) {
      // filter by exact date (ISO format expected by frontend yyyy-mm-dd)
      const date = new Date(joiningDate);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      filter.joiningDate = { $gte: date, $lt: nextDate };
    }
    if (role) filter.role = new RegExp(role, 'i');

    const staffs = await Staff.find(filter)
      .select('staffId name mobileNo role workingShift status salary dayWages')
      .sort({ staffId: -1 }) // Sort by staffId in descending order
      .exec();
    res.json(staffs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
