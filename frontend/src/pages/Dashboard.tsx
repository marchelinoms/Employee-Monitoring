import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { attendanceApi, type Attendance, UserRole } from '../lib/api';
import { Card, Button } from '../components';
import './Dashboard.css';

export function DashboardPage() {
  const { employee, user, hasRole } = useAuth();
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTodayStatus();
  }, []);

  const loadTodayStatus = async () => {
    try {
      const status = await attendanceApi.getTodayStatus();
      setTodayAttendance(status);
    } catch {
      // No attendance today
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Welcome back, {employee?.firstName || user?.email}!</h1>
          <p className="date-text">{today}</p>
        </div>
      </header>

      <div className="dashboard-grid">
        <Card title="Today's Attendance" className="attendance-card">
          {isLoading ? (
            <div className="loading-placeholder">Loading...</div>
          ) : todayAttendance ? (
            <div className="attendance-status">
              <div className="status-badge status-present">
                ✓ Checked In
              </div>
              <div className="attendance-times">
                <div className="time-item">
                  <span className="time-label">Check In</span>
                  <span className="time-value">{formatTime(todayAttendance.checkInAt)}</span>
                </div>
                {todayAttendance.checkOutAt ? (
                  <div className="time-item">
                    <span className="time-label">Check Out</span>
                    <span className="time-value">{formatTime(todayAttendance.checkOutAt)}</span>
                  </div>
                ) : (
                  <div className="time-item">
                    <span className="time-label">Status</span>
                    <span className="time-value working">Working...</span>
                  </div>
                )}
              </div>
              {todayAttendance.workLocation && (
                <p className="work-location">📍 {todayAttendance.workLocation}</p>
              )}
            </div>
          ) : (
            <div className="no-attendance">
              <p className="no-attendance-text">You haven't checked in today</p>
              <Button onClick={() => window.location.href = '/attendance'}>
                Check In Now
              </Button>
            </div>
          )}
        </Card>

        <Card title="Quick Actions">
          <div className="quick-actions">
            <a href="/attendance" className="action-btn">
              <span className="action-icon">📋</span>
              <span>My Attendance</span>
            </a>
            {hasRole(UserRole.HR, UserRole.ADMIN) && (
              <>
                <a href="/employees" className="action-btn">
                  <span className="action-icon">👥</span>
                  <span>Manage Employees</span>
                </a>
                <a href="/attendance-monitor" className="action-btn">
                  <span className="action-icon">📊</span>
                  <span>Monitor Attendance</span>
                </a>
              </>
            )}
          </div>
        </Card>

        <Card title="Profile Information">
          {employee ? (
            <div className="profile-info">
              <div className="profile-item">
                <span className="profile-label">Employee Code</span>
                <span className="profile-value">{employee.employeeCode}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Name</span>
                <span className="profile-value">{employee.fullName}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Email</span>
                <span className="profile-value">{employee.email}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Department</span>
                <span className="profile-value">{employee.departmentName || '-'}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Position</span>
                <span className="profile-value">{employee.position || '-'}</span>
              </div>
            </div>
          ) : (
            <p className="profile-empty">Profile not available</p>
          )}
        </Card>
      </div>
    </div>
  );
}
