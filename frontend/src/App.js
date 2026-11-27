import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { getMe, sessionEnded } from './redux/slices/authSlice';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import EmployerDashboard from './pages/employer/Dashboard';
import EmployerJobs from './pages/employer/Jobs';
import PostJob from './pages/employer/PostJob';
import EmployerApplications from './pages/employer/Applications';
import JobApplicants from './pages/employer/JobApplicants';
import EmployerProfile from './pages/employer/Profile';

import EmployeeDashboard from './pages/employee/Dashboard';
import JobSearch from './pages/employee/JobSearch';
import JobDetail from './pages/employee/JobDetail';
import MyApplications from './pages/employee/MyApplications';
import EmployeeProfile from './pages/employee/Profile';
import SavedJobs from './pages/employee/SavedJobs';

import ProtectedRoute from './components/common/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

function App() {
  const dispatch = useDispatch();
  const { initialized } = useSelector(s => s.auth);
  useEffect(() => {
    const end = () => dispatch(sessionEnded());
    window.addEventListener('hireloom:session-ended', end);
    dispatch(getMe());
    return () => window.removeEventListener('hireloom:session-ended', end);
  }, [dispatch]);
  if (!initialized) return <LoadingSpinner fullScreen />;
  return (
    <Router>
      <ToastContainer position="top-right" autoClose={3000} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/employer" element={<ProtectedRoute role="employer" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<EmployerDashboard />} />
          <Route path="jobs" element={<EmployerJobs />} />
          <Route path="jobs/post" element={<PostJob />} />
          <Route path="jobs/edit/:id" element={<PostJob />} />
          <Route path="applications" element={<EmployerApplications />} />
          <Route path="applications/job/:jobId" element={<JobApplicants />} />
          <Route path="profile" element={<EmployerProfile />} />
        </Route>
        <Route path="/employee" element={<ProtectedRoute role="employee" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<EmployeeDashboard />} />
          <Route path="jobs" element={<JobSearch />} />
          <Route path="jobs/:id" element={<JobDetail />} />
          <Route path="applications" element={<MyApplications />} />
          <Route path="saved-jobs" element={<SavedJobs />} />
          <Route path="profile" element={<EmployeeProfile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
export default App;
