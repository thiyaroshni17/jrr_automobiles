import React from 'react'
import { Routes,Route } from 'react-router-dom'
import { ToastContainer} from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css'
import Landing from './pages/Landing.jsx';
import Resetpassword from './pages/Resetpassword.jsx';
import Home from './pages/Home';
import Login from './pages/Login';
import Jobcardhome from './pages/jobcardhome';
import PettyCashHome from './pages/Pettycashhome.jsx';
import PettyCashPage from './pages/pettycash.jsx';
import WaterWashHome from './pages/waterwashhome.jsx';
import WaterWashPage from './pages/waterwash.jsx';
import BodyShopHome from './pages/bodyshophome.jsx';
import BodyShopPage from './pages/bodyshop.jsx';
import Jobcard from './pages/Jobcard.jsx';
import BillCopy from './pages/Billcopy.jsx';
import BillcopyHome from './pages/Billcopyhome.jsx';
import StaffManagementHomePage from './pages/StaffManagementhome.jsx';
import StaffManagementPage from './pages/StaffManagement.jsx';
import AttendanceHome from './pages/AttendanceHome.jsx';
import AttendancePage from './pages/AttendancePage.jsx';
import SalaryReportPage from './pages/SalaryReport.jsx';
import RevenueReportPage from './pages/RevenueReport.jsx';
import VehicleHistoryPage from './pages/VehicleHistory.jsx';

const App = () => {
  return (
    <div>
      <ToastContainer />
      <Routes>
        <Route path='/' element={<Landing/>}/>
        <Route path='/login' element={<Login/>}/>
        <Route path='/home' element={<Home/>}/>
         <Route path='/jobcard/create' element={<Jobcard/>}/>
          <Route path='/jobcard/:id' element={<Jobcard/>}/>
         <Route path='/jobcardhome' element={<Jobcardhome/>}/>
        <Route path='/resetpass' element={<Resetpassword/>}/>
        <Route path='/pettycashhome' element={<PettyCashHome/>}/>
         <Route path='/pettycash/create' element={<PettyCashPage/>}/>
         <Route path='/pettycash/:id' element={<PettyCashPage/>}/>
         <Route path='/waterwashhome' element={<WaterWashHome/>}/>
         <Route path='/waterwash/create' element={<WaterWashPage/>}/>
         <Route path='/waterwash/:id' element={<WaterWashPage/>}/>
         <Route path='/bodyshophome' element={<BodyShopHome/>}/>
         <Route path='/bodyshop/create' element={<BodyShopPage/>}/>
         <Route path='/bodyshop/:id' element={<BodyShopPage/>}/>
          <Route path='/billcopyhome' element={<BillcopyHome/>}/>
         <Route path='/billcopy/create' element={<BillCopy/>}/>
          <Route path='/billcopy/:id' element={<BillCopy/>}/>
          <Route path='/staffhome' element={<StaffManagementHomePage/>}/>
           <Route path='/staff/create' element={<StaffManagementPage/>}/>
           <Route path='/staff/:staffId' element={<StaffManagementPage/>}/>
           <Route path="/salaryreport" element={<SalaryReportPage />} />
          
           <Route path="/attendancehome" element={<AttendanceHome />} />
           <Route path="/attendance/:date" element={<AttendancePage />} />
            <Route path="/revenuereport" element={<RevenueReportPage />} />
            <Route path="/vehiclehistory" element={<VehicleHistoryPage/>} />
            

          
         
      </Routes>
    </div>
  )
}

export default App