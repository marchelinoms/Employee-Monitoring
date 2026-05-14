import { useState, useEffect } from 'react';
import {
  attendanceApi,
  departmentApi,
  type Attendance,
  type Department,
  type PaginatedResponse,
  type AttendanceSummary,
} from '../lib/api';
import { Card, Button, Input, DataTable, Modal } from '../components';
import './AttendanceMonitor.css';

export function AttendanceMonitorPage() {
  const [attendances, setAttendances] = useState<PaginatedResponse<Attendance> | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);

  // Detail modal
  const [selectedAttendance, setSelectedAttendance] = useState<Attendance | null>(null);

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    loadAttendances();
    loadSummary();
  }, [filterDate, filterDept, filterStatus, page]);

  const loadDepartments = async () => {
    try {
      const data = await departmentApi.getAll();
      setDepartments(data);
    } catch {
      // Ignore
    }
  };

  const loadAttendances = async () => {
    setIsLoading(true);
    try {
      const data = await attendanceApi.getAll({
        date: filterDate,
        departmentId: filterDept || undefined,
        status: filterStatus || undefined,
        page,
        limit: 20,
      });
      setAttendances(data);
    } catch (err) {
      setError('Failed to load attendance data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadSummary = async () => {
    try {
      const startOfMonth = filterDate.substring(0, 7) + '-01';
      const endOfMonth = filterDate;
      const data = await attendanceApi.getSummary(startOfMonth, endOfMonth, filterDept || undefined);
      setSummary(data);
    } catch {
      // Ignore
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const columns = [
    { key: 'employeeCode', header: 'Code', width: '100px' },
    { key: 'employeeName', header: 'Employee Name' },
    { key: 'checkInAt', header: 'Check In', render: (a: Attendance) => formatTime(a.checkInAt) },
    { key: 'checkOutAt', header: 'Check Out', render: (a: Attendance) => a.checkOutAt ? formatTime(a.checkOutAt) : '-' },
    { key: 'workLocation', header: 'Location', render: (a: Attendance) => a.workLocation || '-' },
    {
      key: 'status',
      header: 'Status',
      render: (a: Attendance) => (
        <span className={`status-tag status-${a.status}`}>{a.status}</span>
      ),
    },
    {
      key: 'photos',
      header: 'Proof',
      render: (a: Attendance) => (
        <Button size="sm" variant="ghost" onClick={() => setSelectedAttendance(a)}>
          {a.photos.length > 0 ? `${a.photos.length} photo(s)` : 'View'}
        </Button>
      ),
    },
  ];

  return (
    <div className="monitor-page">
      <header className="page-header">
        <div>
          <h1>Attendance Monitor</h1>
          <p>View and monitor employee attendance records</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      {summary && (
        <div className="summary-cards">
          <div className="summary-card present">
            <span className="summary-value">{summary.totalPresent}</span>
            <span className="summary-label">Present</span>
          </div>
          <div className="summary-card absent">
            <span className="summary-value">{summary.totalAbsent}</span>
            <span className="summary-label">Absent</span>
          </div>
          <div className="summary-card leave">
            <span className="summary-value">{summary.totalLeave}</span>
            <span className="summary-label">Leave</span>
          </div>
          <div className="summary-card sick">
            <span className="summary-value">{summary.totalSick}</span>
            <span className="summary-label">Sick</span>
          </div>
        </div>
      )}

      <Card>
        <div className="filters">
          <Input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
          <select
            className="filter-select"
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="leave">Leave</option>
            <option value="sick">Sick</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={attendances?.items || []}
          keyExtractor={(a) => a.id}
          isLoading={isLoading}
          emptyMessage="No attendance records for selected date"
        />

        {attendances && attendances.totalPages > 1 && (
          <div className="pagination">
            <Button
              size="sm"
              variant="secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="page-info">
              Page {page} of {attendances.totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page === attendances.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </Card>

      <Modal
        isOpen={!!selectedAttendance}
        onClose={() => setSelectedAttendance(null)}
        title="Attendance Details"
        size="md"
      >
        {selectedAttendance && (
          <div className="attendance-detail">
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Employee</span>
                <span className="detail-value">
                  {selectedAttendance.employeeName} ({selectedAttendance.employeeCode})
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Date</span>
                <span className="detail-value">
                  {new Date(selectedAttendance.attendanceDate).toLocaleDateString('id-ID')}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Check In</span>
                <span className="detail-value">{formatTime(selectedAttendance.checkInAt)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Check Out</span>
                <span className="detail-value">
                  {selectedAttendance.checkOutAt ? formatTime(selectedAttendance.checkOutAt) : '-'}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Location</span>
                <span className="detail-value">{selectedAttendance.workLocation || '-'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Notes</span>
                <span className="detail-value">{selectedAttendance.notes || '-'}</span>
              </div>
            </div>

            {selectedAttendance.photos.length > 0 && (
              <div className="photos-section">
                <h4>Photo Proof</h4>
                <div className="photos-grid">
                  {selectedAttendance.photos.map((photo) => (
                    <a key={photo.id} href={photo.url} target="_blank" rel="noopener noreferrer">
                      <img src={photo.url} alt="Attendance proof" className="detail-photo" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
