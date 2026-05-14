import { useState, useEffect, useRef } from 'react';
import { attendanceApi, type Attendance, type PaginatedResponse } from '../lib/api';
import { Card, Button, Input, DataTable } from '../components';
import './Attendance.css';

export function AttendancePage() {
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [history, setHistory] = useState<PaginatedResponse<Attendance> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [notes, setNotes] = useState('');
  const [workLocation, setWorkLocation] = useState('Home Office');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [today, historyData] = await Promise.all([
        attendanceApi.getTodayStatus().catch(() => null),
        attendanceApi.getMyHistory({ limit: 10 }),
      ]);
      setTodayAttendance(today);
      setHistory(historyData);
    } catch {
      setError('Failed to load attendance data');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Photo must be less than 5MB');
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleCheckIn = async () => {
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      const result = await attendanceApi.checkIn(
        { notes, workLocation },
        photoFile || undefined,
      );
      setTodayAttendance(result);
      setSuccess('Check-in successful!');
      setNotes('');
      setPhotoFile(null);
      setPhotoPreview(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-in failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      const result = await attendanceApi.checkOut(notes || undefined);
      setTodayAttendance(result);
      setSuccess('Check-out successful!');
      setNotes('');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-out failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const historyColumns = [
    { key: 'attendanceDate', header: 'Date', render: (a: Attendance) => formatDate(a.attendanceDate) },
    { key: 'checkInAt', header: 'Check In', render: (a: Attendance) => formatTime(a.checkInAt) },
    { key: 'checkOutAt', header: 'Check Out', render: (a: Attendance) => a.checkOutAt ? formatTime(a.checkOutAt) : '-' },
    { key: 'workLocation', header: 'Location', render: (a: Attendance) => a.workLocation || '-' },
    {
      key: 'status',
      header: 'Status',
      render: (a: Attendance) => (
        <span className={`status-tag status-${a.status}`}>
          {a.status}
        </span>
      ),
    },
    {
      key: 'photos',
      header: 'Photo',
      render: (a: Attendance) => a.photos.length > 0 ? `${a.photos.length} photo(s)` : '-',
    },
  ];

  return (
    <div className="attendance-page">
      <header className="page-header">
        <h1>My Attendance</h1>
        <p>Check in/out and view your attendance history</p>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="attendance-grid">
        <Card title="Today's Check-in" className="checkin-card">
          {isLoading ? (
            <div className="loading">Loading...</div>
          ) : todayAttendance ? (
            <div className="today-status">
              <div className="status-info">
                <p><strong>Check-in:</strong> {formatTime(todayAttendance.checkInAt)}</p>
                {todayAttendance.checkOutAt ? (
                  <p><strong>Check-out:</strong> {formatTime(todayAttendance.checkOutAt)}</p>
                ) : (
                  <p className="working-status">Currently working...</p>
                )}
                {todayAttendance.workLocation && (
                  <p><strong>Location:</strong> {todayAttendance.workLocation}</p>
                )}
              </div>

              {todayAttendance.photos.length > 0 && (
                <div className="photos-preview">
                  {todayAttendance.photos.map((photo) => (
                    <img key={photo.id} src={photo.url} alt="Attendance proof" className="photo-thumb" />
                  ))}
                </div>
              )}

              {!todayAttendance.checkOutAt && (
                <div className="checkout-form">
                  <Input
                    label="Notes (optional)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add notes for check-out"
                    fullWidth
                  />
                  <Button onClick={handleCheckOut} isLoading={isSubmitting}>
                    Check Out
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="checkin-form">
              <Input
                label="Work Location"
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                placeholder="e.g., Home Office"
                fullWidth
              />

              <Input
                label="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes"
                fullWidth
              />

              <div className="photo-upload">
                <label className="photo-label">Photo Proof</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="photo-input"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {photoFile ? 'Change Photo' : 'Upload Photo'}
                </Button>

                {photoPreview && (
                  <div className="photo-preview-container">
                    <img src={photoPreview} alt="Preview" className="photo-preview" />
                    <button
                      className="remove-photo"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview(null);
                      }}
                    >
                      &times;
                    </button>
                  </div>
                )}
              </div>

              <Button onClick={handleCheckIn} isLoading={isSubmitting} fullWidth>
                Check In Now
              </Button>
            </div>
          )}
        </Card>

        <Card title="Attendance History" className="history-card">
          <DataTable
            columns={historyColumns}
            data={history?.items || []}
            keyExtractor={(a) => a.id}
            isLoading={isLoading}
            emptyMessage="No attendance records found"
          />
        </Card>
      </div>
    </div>
  );
}
