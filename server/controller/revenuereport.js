// controller/revenueReport.js
const PettyCash = require("../models/PettyCash");          // monthly expense (sum totalDailyExpenses)
const Jobcard = require("../models/jobcard");              // to count jobcards
const BillCopy = require("../models/bill");                // bill copies
const CollectionWW = require("../models/collectionWW");    // water wash collection
const CollectionBS = require("../models/collectionBS");    // body shop collection

exports.getMonthlyRevenueReport = async (req, res) => {
  try {
    const { year, month } = req.query; // month: 1-12
    if (!year || !month) {
      return res.status(400).json({ message: "Year and month are required" });
    }

    const y = parseInt(year, 10);
    const m = parseInt(month, 10) - 1; // JS month 0-11

    const start = new Date(Date.UTC(y, m, 1));
    const end = new Date(Date.UTC(y, m + 1, 1));
    
    console.log("Revenue Report Query:", { year: y, month: m + 1, start, end });

    // 1) Monthly expense from petty cash days
    const pettyAgg = await PettyCash.aggregate([
      {
        $match: {
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: null,
          totalExpense: { $sum: "$totalDailyExpenses" },
        },
      },
    ]);
    const monthlyExpense = pettyAgg[0]?.totalExpense || 0;
    console.log("Petty Cash Aggregate:", pettyAgg, "Monthly Expense:", monthlyExpense);

    // 2) Number of jobcards created in that month
    const jobcardCount = await Jobcard.countDocuments({
      createdAt: { $gte: start, $lt: end },
    });
    console.log("Jobcard Count:", jobcardCount);

    // 3) Number of bill copies
    const billCopyCount = await BillCopy.countDocuments({
      createdAt: { $gte: start, $lt: end },
    });
    console.log("Bill Copy Count:", billCopyCount);

    // 4) Income + entry counts from Water Wash collection
    const wwAgg = await CollectionWW.aggregate([
      {
        $match: {
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: "$totalDailyAmount" },
          entryCount: { $sum: { $size: "$entries" } },
        },
      },
    ]);
    const wwIncome = wwAgg[0]?.totalIncome || 0;
    const wwEntryCount = wwAgg[0]?.entryCount || 0;
    console.log("Water Wash Aggregate:", wwAgg, "WW Income:", wwIncome, "WW Entry Count:", wwEntryCount);

    // 5) Income from Body Shop collection
    const bsAgg = await CollectionBS.aggregate([
      {
        $match: {
          date: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: "$totalDailyAmount" },
        },
      },
    ]);
    const bsIncome = bsAgg[0]?.totalIncome || 0;
    console.log("Body Shop Aggregate:", bsAgg, "BS Income:", bsIncome);

    // 6) Monthly income & profit
    const monthlyIncome = wwIncome + bsIncome; // plus any other income sources if you add later
    const profit = monthlyIncome - monthlyExpense;

    res.json({
      year: y,
      month: m + 1,
      monthlyExpense,
      monthlyIncome,
      profit,
      jobcardCount,
      billCopyCount,
      wwIncome,
      bsIncome,
      wwEntryCount,
    });
  } catch (err) {
    console.error("Revenue report error:", err);
    res.status(500).json({ message: err.message });
  }
};
