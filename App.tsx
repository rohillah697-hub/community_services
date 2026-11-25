import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { LoginPage, PatientSignupPage, DoctorSignupPage } from './pages/Auth';
import { PatientDashboard, BookAppointment, PatientLiveQueue, PatientAppointments, PatientProfile } from './pages/PatientPages';
import { DoctorDashboard, DoctorPatients, DoctorLiveQueue, DoctorAppointments, DoctorClinicSettings, DoctorRecords, DoctorReports } from './pages/DoctorPages';
import { Toaster } from 'react-hot-toast';

// Protected route wrappers
function PatientRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/" replace />;
  if (currentUser.role !== 'patient') return <Navigate to="/doctor/dashboard" replace />;
  return <>{children}</>;
}

function DoctorRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/" replace />;
  if (currentUser.role !== 'doctor') return <Navigate to="/patient/dashboard" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (currentUser) {
    return <Navigate to={currentUser.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard'} replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/signup/patient" element={<PublicRoute><PatientSignupPage /></PublicRoute>} />
      <Route path="/signup/doctor" element={<PublicRoute><DoctorSignupPage /></PublicRoute>} />

      {/* Patient Routes */}
      <Route path="/patient/dashboard" element={<PatientRoute><PatientDashboard /></PatientRoute>} />
      <Route path="/patient/book-appointment" element={<PatientRoute><BookAppointment /></PatientRoute>} />
      <Route path="/patient/live-queue" element={<PatientRoute><PatientLiveQueue /></PatientRoute>} />
      <Route path="/patient/appointments" element={<PatientRoute><PatientAppointments /></PatientRoute>} />
      <Route path="/patient/profile" element={<PatientRoute><PatientProfile /></PatientRoute>} />

      {/* Doctor Routes */}
      <Route path="/doctor/dashboard" element={<DoctorRoute><DoctorDashboard /></DoctorRoute>} />
      <Route path="/doctor/patients" element={<DoctorRoute><DoctorPatients /></DoctorRoute>} />
      <Route path="/doctor/live-queue" element={<DoctorRoute><DoctorLiveQueue /></DoctorRoute>} />
      <Route path="/doctor/appointments" element={<DoctorRoute><DoctorAppointments /></DoctorRoute>} />
      <Route path="/doctor/clinic-settings" element={<DoctorRoute><DoctorClinicSettings /></DoctorRoute>} />
      <Route path="/doctor/records" element={<DoctorRoute><DoctorRecords /></DoctorRoute>} />
      <Route path="/doctor/reports" element={<DoctorRoute><DoctorReports /></DoctorRoute>} />

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <Toaster position="top-right" toastOptions={{
          duration: 3000,
          style: { borderRadius: '12px', background: '#183B4E', color: '#fff', fontSize: '14px' },
          success: { iconTheme: { primary: '#64CCC5', secondary: '#fff' } },
          error: { iconTheme: { primary: '#DC2626', secondary: '#fff' } },
        }} />
        <AppRoutes />
      </AppProvider>
    </HashRouter>
  );
}
