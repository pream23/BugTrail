import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BugsPage from './pages/BugsPage';
import BugDetailPage from './pages/BugDetailPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import TeamPage from './pages/TeamPage';
import NotFoundPage from './pages/NotFoundPage';

const AppShell = ({ children }) => (
  <ProtectedRoute>
    <Layout>{children}</Layout>
  </ProtectedRoute>
);

const App = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />

    <Route path="/" element={<AppShell><DashboardPage /></AppShell>} />
    <Route path="/bugs" element={<AppShell><BugsPage /></AppShell>} />
    <Route path="/bugs/:id" element={<AppShell><BugDetailPage /></AppShell>} />
    <Route path="/projects" element={<AppShell><ProjectsPage /></AppShell>} />
    <Route path="/projects/:id" element={<AppShell><ProjectDetailPage /></AppShell>} />
    <Route path="/team" element={<AppShell><TeamPage /></AppShell>} />

    <Route path="/404" element={<NotFoundPage />} />
    <Route path="*" element={<Navigate to="/404" replace />} />
  </Routes>
);

export default App;
