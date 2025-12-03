import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import {AppContent} from "../context/context";
import assets from "../assets/assets";

export default function AttendanceHome() {
  const navigate = useNavigate();
  const { backendurl } = useContext(AppContent);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [currentDate, setCurrentDate] = useState(new Date());

  const handleDateClick = (date) => {
    setSelectedDate(date);
    navigate(`/attendance/${date}`);
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const navigateYear = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setFullYear(currentDate.getFullYear() + direction);
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date().toISOString().slice(0, 10));
  };

  const generateCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    // Start days
    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null);
    }

    // Days in month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day).toISOString().slice(0, 10));
    }

    return days;
  };

  const calendarDays = generateCalendar();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="attendance-home-page" style={{
      "--bg": "#ffffff", "--panel": "#f6f7f9", "--text": "#0f172a",
      "--muted": "#475569", "--border": "#e5e7eb", "--brand": "#0ea5e9",
      "--btn": "#0ea5e9", "--btn-contrast": "#ffffff", "--shadow": "0 1px 2px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.1)"
    }}>
      <style>{`
        .attendance-home-page { min-height: 100vh; background: var(--bg); color: var(--text); padding: 16px 20px 32px; }
        .topbar { display: grid; grid-template-columns: 1fr auto; align-items: center; margin-bottom: 24px; gap: 12px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .logo { height: 44px; width: auto; object-fit: contain; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.25)); }
        .company { font-size: 18px; font-weight: 800; }
        .subtitle { font-size: 12px; color: var(--muted); }
        .btn, .btn-ghost { border: 1px solid transparent; border-radius: 10px; padding: 12px 20px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
        .btn { background: var(--btn); color: var(--btn-contrast); }
        .btn:hover { filter: brightness(0.95); }
        .btn-ghost { background: transparent; color: var(--text); border-color: var(--border); }
        .btn-ghost:hover { background: rgba(148,163,184,0.12); }
        .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 24px; box-shadow: var(--shadow); }
        .calendar-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
        .month-year { display: flex; align-items: center; gap: 16px; }
        .month-title { font-size: 20px; font-weight: 700; color: var(--text); }
        .nav-btn { background: var(--brand); color: white; border: none; width: 36px; height: 36px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 16px; }
        .nav-btn:hover { background: #0d96d6; }
        .today-btn { background: #10b981; color: white; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 600; }
        .today-btn:hover { background: #0ca678; }
        .calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; }
        .calendar-header-label { text-align: center; font-weight: 600; padding: 12px; color: var(--muted); font-size: 12px; }
        .calendar-day { aspect-ratio: 1; border: 2px solid var(--border); border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; font-weight: 500; }
        .calendar-day:hover { background: rgba(14,165,233,0.1); border-color: var(--brand); }
        .calendar-day.today { background: var(--brand); color: white; }
        .calendar-day.selected { background: #10b981; color: white; border-color: #059669; }
        .calendar-day.empty { background: transparent; cursor: default; border-color: transparent; }
        @media (max-width: 768px) { 
          .calendar-grid { grid-template-columns: repeat(4, 1fr); }
          .month-year { flex-direction: column; gap: 12px; }
        }
      `}</style>

      <div className="topbar">
        <div className="brand">
          <img src={assets.logo} alt="JRR Automobiles" className="logo" height="56" draggable="false" />
          <div>
            <div className="company">JRR Automobiles</div>
            <div className="subtitle">Attendance Management</div>
          </div>
        </div>
        <div>
          <button className="btn-ghost" onClick={() => navigate("/home")}>← Dashboard</button>
        </div>
      </div>

      <div className="panel">
        <div className="calendar-header">
          <h3 style={{ margin: 0, color: "var(--text)" }}>Select Date</h3>
          <button className="today-btn" onClick={goToToday}>Today</button>
        </div>
        
        <div className="month-year">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="nav-btn" onClick={() => navigateYear(-1)}>◀◀</button>
            <button className="nav-btn" onClick={() => navigateMonth(-1)}>◀</button>
            <div className="month-title">{monthNames[month]} {year}</div>
            <button className="nav-btn" onClick={() => navigateMonth(1)}>▶</button>
            <button className="nav-btn" onClick={() => navigateYear(1)}>▶▶</button>
          </div>
        </div>

        <div className="calendar-grid">
          <div className="calendar-header-label">Sun</div>
          <div className="calendar-header-label">Mon</div>
          <div className="calendar-header-label">Tue</div>
          <div className="calendar-header-label">Wed</div>
          <div className="calendar-header-label">Thu</div>
          <div className="calendar-header-label">Fri</div>
          <div className="calendar-header-label">Sat</div>
          
          {calendarDays.map((day, idx) => (
            <div
              key={idx}
              className={`calendar-day ${day === selectedDate ? 'selected' : ''} ${!day ? 'empty' : ''} ${day === new Date().toISOString().slice(0,10) ? 'today' : ''}`}
              onClick={() => day && handleDateClick(day)}
            >
              {day ? new Date(day).getDate() : ''}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
