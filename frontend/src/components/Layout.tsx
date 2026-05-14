import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../lib/api';
import './Layout.css';

export function Layout() {
  const { user, employee, logout, hasRole } = useAuth();

  const isHROrAdmin = hasRole(UserRole.HR, UserRole.ADMIN);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="logo">EMP</h1>
          <span className="logo-text">Monitoring</span>
        </div>

        <nav className="nav">
          <NavLink to="/dashboard" className="nav-link">
            <span className="nav-icon">🏠</span>
            Dashboard
          </NavLink>

          <NavLink to="/attendance" className="nav-link">
            <span className="nav-icon">📋</span>
            My Attendance
          </NavLink>

          {isHROrAdmin && (
            <>
              <div className="nav-divider" />
              <span className="nav-section">Management</span>

              <NavLink to="/employees" className="nav-link">
                <span className="nav-icon">👥</span>
                Employees
              </NavLink>

              <NavLink to="/attendance-monitor" className="nav-link">
                <span className="nav-icon">📊</span>
                Attendance Monitor
              </NavLink>

              <NavLink to="/departments" className="nav-link">
                <span className="nav-icon">🏢</span>
                Departments
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {employee?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="user-details">
              <span className="user-name">
                {employee ? `${employee.firstName} ${employee.lastName}` : user?.email}
              </span>
              <span className="user-role">{user?.role}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
