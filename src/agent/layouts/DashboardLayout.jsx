import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Navbar } from '../components/layout/Navbar';
import { ToastContainer } from '../components/common/ToastContainer';

export const DashboardLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Toast Notifications */}
      <ToastContainer />

      {/* Sidebar Navigation */}
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />

      {/* Top Navbar */}
      <Navbar isCollapsed={isCollapsed} />

      {/* Main Content Area */}
      <main
        className={`flex-1 min-w-0 transition-all duration-300 pt-16 px-4 sm:px-6 py-6 ml-0 ${
          isCollapsed ? 'lg:ml-16' : 'lg:ml-[304px]'
        }`}
      >
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
