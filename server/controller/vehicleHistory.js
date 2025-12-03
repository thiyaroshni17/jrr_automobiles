// controller/vehicleHistory.js
const Jobcard = require("../models/jobcard");  // assumes jobcard has vehicleNo, customer details, services, totalAmount
const BillCopy = require("../models/bill");    // bill copies might also have vehicle info

// Test endpoint to check if jobcards exist
exports.testJobcards = async (req, res) => {
  try {
    const jobcards = await Jobcard.find().limit(5);
    res.json({ message: "Test successful", count: jobcards.length, jobcards });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getVehicleHistory = async (req, res) => {
  try {
    const { vehicleNo } = req.query;
    console.log("🔍 Vehicle History API called with:", vehicleNo);
    
    if (!vehicleNo?.trim()) {
      return res.status(400).json({ message: "Vehicle number is required" });
    }

    const searchRegNo = vehicleNo.trim().toUpperCase();
    console.log("🔍 Searching for vehicle:", searchRegNo);

    // Search jobcards by vehicle number (case insensitive)
    const jobcards = await Jobcard.find({
      regno: { $regex: searchRegNo, $options: 'i' }
    })
    .select('regno customername mobileno emailid address vehiclemodel brand fueltype jobs grandtotal createdAt jobcardno complaint')
    .sort({ createdAt: -1 })
    .lean();

    console.log("🔍 Found jobcards:", jobcards.length);
    console.log("🔍 Jobcards data:", JSON.stringify(jobcards, null, 2));

    if (!jobcards.length) {
      console.log("🔍 No jobcards found for vehicle:", searchRegNo);
      return res.json({ 
        vehicleNo: searchRegNo, 
        customer: null, 
        history: [], 
        grandTotal: 0, 
        totalVisits: 0 
      });
    }

    // Calculate grand total
    const grandTotal = jobcards.reduce((sum, jc) => sum + (jc.grandtotal || 0), 0);
    console.log("🔍 Grand total calculated:", grandTotal);

    // Transform the data to match frontend expectations
    const history = jobcards.map(jc => ({
      createdAt: jc.createdAt,
      jobcardNo: jc.jobcardno || "N/A",
      services: jc.jobs ? jc.jobs.map(job => job.description).filter(desc => desc) : [],
      complaint: jc.complaint || "",
      grandTotal: jc.grandtotal || 0
    }));

    // Also fetch bill copies for the same vehicle
    const billCopies = await BillCopy.find({
      regno: { $regex: searchRegNo, $options: 'i' }
    })
    .select('billcopyno jobcardno date customername mobileno email regno vehiclemodel brand fueltype spares labors grandtotal createdAt complaint remarks')
    .sort({ createdAt: -1 })
    .lean();

    console.log("🔍 Found bill copies:", billCopies.length);
console.log("🔍 Bill copies data:", JSON.stringify(billCopies, null, 2));
if (billCopies.length > 0) {
  console.log("🔍 First bill copy complaint field:", billCopies[0].complaint);
  console.log("🔍 First bill copy complaint type:", typeof billCopies[0].complaint);
  console.log("🔍 First bill copy remarks field:", billCopies[0].remarks);
  console.log("🔍 First bill copy remarks type:", typeof billCopies[0].remarks);
  console.log("🔍 First bill copy all fields:", Object.keys(billCopies[0]));
  console.log("🔍 First bill copy complaint value:", JSON.stringify(billCopies[0].complaint));
  console.log("🔍 First bill copy remarks value:", JSON.stringify(billCopies[0].remarks));
  
  // Check for alternative field names
  console.log("🔍 Checking for alternative complaint field names:");
  console.log("  - complaint:", billCopies[0].complaint);
  console.log("  - complaints:", billCopies[0].complaints);
  console.log("  - customerComplaint:", billCopies[0].customerComplaint);
  console.log("  - customer_complaint:", billCopies[0].customer_complaint);
  console.log("  - customer_complaints:", billCopies[0].customer_complaints);
  console.log("  - issue:", billCopies[0].issue);
  console.log("  - issues:", billCopies[0].issues);
}

    const billHistory = billCopies.map(bc => ({
      createdAt: bc.createdAt,
      billNo: bc.billcopyno || "N/A",
      jobcardNo: bc.jobcardno || "N/A",
      services: bc.labors ? bc.labors.map(lb => lb.description).filter(desc => desc) : [],
      complaint: bc.complaint || bc.complaints || bc.customerComplaint || bc.customer_complaint || bc.customer_complaints || bc.issue || bc.issues || "",
      remarks: bc.remarks || "",
      grandTotal: bc.grandtotal || 0
    }));

    // Extract customer details from the first jobcard
    const firstJobcard = jobcards[0];
    const customerDetails = {
      name: firstJobcard.customername || firstJobcard.customerName || "",
      mobileNo: firstJobcard.mobileno || firstJobcard.mobileNo || "",
      email: firstJobcard.emailid || firstJobcard.email || "",
      vehicleModel: firstJobcard.vehiclemodel || firstJobcard.vehicleModel || "",
      brand: firstJobcard.brand || "",
      fuelType: firstJobcard.fueltype || firstJobcard.fuelType || "",
      address: firstJobcard.address || ""
    };

    console.log("🔍 Customer details:", customerDetails);
    console.log("🔍 Jobcard history data:", history);
    console.log("🔍 Bill copy history data:", billHistory);

    // Calculate total visits based on bill copies since jobcard history is removed
    const totalVisits = billCopies.length;

    const responseData = {
      vehicleNo: searchRegNo,
      customer: customerDetails,
      jobcardHistory: history,
      billCopyHistory: billHistory,
      totalVisits: totalVisits
    };

    console.log("🔍 Final response:", JSON.stringify(responseData, null, 2));
    res.json(responseData);

  } catch (err) {
    console.error("❌ Vehicle history error:", err);
    res.status(500).json({ message: err.message });
  }
};
