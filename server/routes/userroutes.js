const express = require('express')
const { register, login, logout, Resetpasswordotp, resetpassword, isauth, userdata } = require('../controller/user.js')
const userauth = require('../middleware/userauth.js')

const { createPettyCash,updatePettyCash,deletePettyCash,listPettyCash,getPettyCashById,addPettyEntry,updatePettyEntry,deletePettyEntry} = require("../controller/pettycash.js");
const {createWaterWash,updateWaterWash,deleteWaterWash,listWaterWash,getWaterWashById,addWashEntry,updateWashEntry,deleteWashEntry,} = require("../controller/collectionWW.js");
const {createBodyShop,updateBodyShop,deleteBodyShop,listBodyShop,getBodyShopById,addBodyEntry,updateBodyEntry,deleteBodyEntry,} = require("../controller/collectionBS.JS");
const ctrl = require('../controller/jobcard'); 
const ctrls = require("../controller/bill.js");
const staffController = require('../controller/staff');
const Router = express.Router()

Router.post('/register',register)
Router.post('/login',login)
Router.post('/logout',logout)
Router.get('/isauth',userauth,isauth)
Router.get('/data',userauth,userdata)
Router.post('/resetotp',Resetpasswordotp)
Router.post('/resetpassword',resetpassword)



Router.post('/jobcard/create', ctrl.createJobcard);
Router.get('/jobcard/list', ctrl.listJobcards);
Router.get('/jobcard/list/:id', ctrl.getJobcardById);
Router.put('/jobcard/update/:id', ctrl.updateJobcard);
Router.delete('/jobcard/delete/:id', ctrl.deleteJobcard);



Router.post("/pettycash/create", createPettyCash);
Router.put("/pettycash/update/:id", updatePettyCash);
Router.delete("/pettycash/delete/:id", deletePettyCash);
Router.get("/pettycash/list", listPettyCash);
Router.get("/pettycash/:id", getPettyCashById);
Router.post("/pettycash/:id/entry", addPettyEntry);
Router.put("/pettycash/:id/entry/:entryId", updatePettyEntry);
Router.delete("/pettycash/:id/entry/:entryId", deletePettyEntry);


Router.post("/waterwash/create", createWaterWash);
Router.put("/waterwash/update/:id", updateWaterWash);
Router.delete("/waterwash/delete/:id", deleteWaterWash);
Router.get("/waterwash/list", listWaterWash);
Router.get("/waterwash/:id", getWaterWashById);
Router.post("/waterwash/:id/entry", addWashEntry);
Router.put("/waterwash/:id/entry/:entryId", updateWashEntry);
Router.delete("/waterwash/:id/entry/:entryId", deleteWashEntry);


Router.post("/bodyshop/create", createBodyShop);
Router.put("/bodyshop/update/:id", updateBodyShop);
Router.delete("/bodyshop/delete/:id", deleteBodyShop);
Router.get("/bodyshop/list", listBodyShop);
Router.get("/bodyshop/:id", getBodyShopById);
Router.post("/bodyshop/:id/entry", addBodyEntry);
Router.put("/bodyshop/:id/entry/:entryId", updateBodyEntry);
Router.delete("/bodyshop/:id/entry/:entryId", deleteBodyEntry);


Router.post('/billcopy/create', ctrls.createBillCopy);
Router.put('/billcopy/update/:id', ctrls.updateBillCopy);
Router.delete('/billcopy/delete/:id', ctrls.deleteBillCopy);
Router.get('/billcopy/list', ctrls.listBillCopies);
Router.get('/billcopy/:id', ctrls.getBillCopyById);


Router.post('/staff/add', staffController.addStaff);
Router.put('/staff/update/:staffId', staffController.updateStaff);
Router.get('/staff/list', staffController.getAllStaff);
Router.get('/staff/:staffId', staffController.getStaffById);
Router.get('/staff', staffController.listStaff);

const {
  getAttendanceByDate,
  saveAttendance,
  saveAdvance,
  getAdvancesByDate
} = require("../controller/attendance");

Router.get("/attendance/:date", getAttendanceByDate);
Router.post("/attendance/:date", saveAttendance);
Router.post("/advance", saveAdvance);
Router.get("/advance/:date", getAdvancesByDate);

const { getMonthlySalaryReport } = require("../controller/salaryReport");

Router.get("/salary-report", getMonthlySalaryReport);

const { getMonthlyRevenueReport } = require("../controller/revenuereport");

Router.get("/revenue-report", getMonthlyRevenueReport);

const { getVehicleHistory, testJobcards } = require("../controller/vehicleHistory");
Router.get("/vehicle-history", getVehicleHistory);
Router.get("/test-jobcards", testJobcards);















module.exports = Router