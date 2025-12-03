import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AppContent } from '../context/context';

const AttendanceModal = ({ date, staffMembers, onClose }) => {
  const { backendurl } = useContext(AppContent);
  const API = backendurl || "/jrr";
  const [attendance, setAttendance] = useState({});
  const [pastAttendance, setPastAttendance] = useState([]);
  const [isToday, setIsToday] = useState(false);
  const [loading, setLoading] = useState(true);
  // Removed unused error state
  
  // NEW: State for the Status Popup
  const [saveStatus, setSaveStatus] = useState(null); // null | 'success' | 'error'

  useEffect(() => {
    if (date && staffMembers.length > 0) {
      setLoading(true);
      setSaveStatus(null); // Reset popup state on open

      const today = new Date();
      const selectedDate = new Date(date);
      
      // Normalize dates to compare just the day, not the time
      today.setHours(0,0,0,0);
      selectedDate.setHours(0,0,0,0);

      const isSameDay = today.getTime() === selectedDate.getTime();
      setIsToday(isSameDay);

      if (isSameDay) {
        // Initialize attendance data with staff members
        const initialAttendance = {};
        staffMembers.forEach(staff => {
          initialAttendance[staff._id] = 'Present';
        });
        setAttendance(initialAttendance);
        setLoading(false);
      } else {
        // --- VIEW MODE ---
        const dateString = selectedDate.toISOString().split('T')[0];
        axios.get(`${API}/calendar/overview?start=${dateString}&end=${dateString}`)
          .then(response => {
            const pastData = Array.isArray(response.data) ? response.data : [];
            setPastAttendance(pastData);
            setLoading(false);
          })
          .catch(err => {
            console.error(err);
            setLoading(false);
          });
      }
    }
  }, [date, staffMembers, API]);

  const handleStatusChange = (staffId, status) => {
    setAttendance(prev => ({ ...prev, [staffId]: status }));
  };

  const handleSave = () => {
    const attendanceData = Object.keys(attendance).map(staffId => ({
      staffId,
      status: attendance[staffId],
      date: new Date(date).toISOString().split('T')[0]
    }));

    axios.post(`${API}/attendance/attendance`, { attendance: attendanceData })
      .then(() => {
        // SHOW SUCCESS POPUP instead of closing immediately
        setSaveStatus('success');
      })
      .catch(error => {
        console.error('Error saving:', error);
        setSaveStatus('error');
      });
  };

  // NEW: Handle closing the popup
  const handleCloseStatus = () => {
    if (saveStatus === 'success') {
        onClose(); // Close the modal if success
    } else {
        setSaveStatus(null); // Go back to form if error
    }
  };

  if (!date) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white p-6 rounded-lg w-full max-w-lg shadow-xl relative">
        
        {/* --- STATUS POPUP OVERLAY --- */}
        {saveStatus && (
            <div className="absolute inset-0 bg-white rounded-lg z-10 flex flex-col justify-center items-center p-8">
                {saveStatus === 'success' ? (
                    <>
                        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-3xl mb-4">✓</div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Success!</h3>
                        <p className="text-gray-600 mb-6">Attendance saved successfully.</p>
                        <button onClick={handleCloseStatus} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded">OK</button>
                    </>
                ) : (
                    <>
                        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-3xl mb-4">✕</div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Error!</h3>
                        <p className="text-gray-600 mb-6">Failed to save. Please try again.</p>
                        <button onClick={handleCloseStatus} className="bg-gray-800 hover:bg-gray-900 text-white font-bold py-2 px-6 rounded">Go Back</button>
                    </>
                )}
            </div>
        )}

        {/* Header */}
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h2 className="text-xl font-bold">
            {date ? new Date(date).toLocaleDateString() : 'Date Selection'}
          </h2>
          <button onClick={onClose} className="text-2xl font-bold text-gray-400 hover:text-red-500">&times;</button>
        </div>

        {/* Body */}
        {loading ? (
          <div className="text-center py-10 text-gray-500">Loading data...</div>
        ) : (
          <>
            {isToday ? (
              /* EDIT MODE FORM */
              <div className="max-h-[60vh] overflow-y-auto">
                {staffMembers.length === 0 ? (
                   <p className="text-center text-gray-500">No staff members found.</p>
                ) : (
                   <ul className="space-y-4">
                    {staffMembers.map(s => (
                      <li key={s._id} className="bg-gray-50 p-3 rounded-lg">
                        <div className="font-bold text-gray-800 mb-2">{s.name}</div>
                        
                        {/* MODIFIED RADIO BUTTONS SECTION */}
                        <div className="flex flex-wrap gap-3">
                          {['Present', 'Half Day', 'Absent', 'On Leave'].map(status => (
                            <label key={status} className="flex items-center cursor-pointer text-sm bg-white px-2 py-1 rounded border hover:bg-gray-50 transition">
                              <input
                                type="radio"
                                name={`status-${s._id}`}
                                value={status}
                                checked={attendance[s._id] === status}
                                onChange={() => handleStatusChange(s._id, status)}
                                className="mr-2 accent-blue-600"
                              />
                              <span className={
                                status === 'Present' ? 'text-green-700 font-medium' :
                                status === 'Half Day' ? 'text-yellow-600 font-medium' :
                                status === 'Absent' ? 'text-red-600 font-medium' : 'text-gray-600 font-medium'
                              }>
                                {status}
                              </span>
                            </label>
                          ))}
                        </div>

                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-6 flex justify-end space-x-3">
                  <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">Cancel</button>
                  <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 shadow font-bold">Save Changes</button>
                </div>
              </div>
            ) : (
              /* VIEW MODE LIST */
              <div>
                <ul className="space-y-2">
                  {pastAttendance.length > 0 ? pastAttendance.map(record => (
                    <li key={record._id} className="flex justify-between p-3 bg-gray-50 rounded border-l-4 border-blue-500">
                      <span className="font-medium">{record.staffId?.name || 'Unknown'}</span>
                      <span className={
                        record.status === 'Present' ? 'text-green-600 font-bold' : 
                        record.status === 'Half Day' ? 'text-yellow-600 font-bold' : 
                        record.status === 'Absent' ? 'text-red-500 font-bold' : 'text-orange-500'
                      }>
                        {record.status}
                      </span>
                    </li>
                  )) : <p className="text-center text-gray-500 py-4">No attendance marked for this day.</p>}
                </ul>
                <button onClick={onClose} className="mt-4 w-full bg-gray-200 text-gray-800 py-2 rounded hover:bg-gray-300">Close</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AttendanceModal;