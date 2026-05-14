import { useState, useEffect } from 'react';
import {
  employeeApi,
  departmentApi,
  type Employee,
  type Department,
  type PaginatedResponse,
  type CreateEmployeeRequest,
  EmployeeStatus,
  UserRole,
} from '../lib/api';
import { Card, Button, Input, DataTable, Modal } from '../components';
import './Employees.css';

export function EmployeesPage() {
  const [employees, setEmployees] = useState<PaginatedResponse<Employee> | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form
  const [form, setForm] = useState<CreateEmployeeRequest>({
    employeeCode: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phoneNumber: '',
    joinDate: new Date().toISOString().split('T')[0],
    position: '',
    departmentId: '',
    role: UserRole.EMPLOYEE,
  });

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [search, filterDept, filterStatus, page]);

  const loadDepartments = async () => {
    try {
      const data = await departmentApi.getAll();
      setDepartments(data);
    } catch {
      // Ignore
    }
  };

  const loadEmployees = async () => {
    setIsLoading(true);
    try {
      const data = await employeeApi.getAll({
        search: search || undefined,
        departmentId: filterDept || undefined,
        status: filterStatus || undefined,
        page,
        limit: 15,
      });
      setEmployees(data);
    } catch (err) {
      setError('Failed to load employees');
    } finally {
      setIsLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingEmployee(null);
    setForm({
      employeeCode: '',
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      phoneNumber: '',
      joinDate: new Date().toISOString().split('T')[0],
      position: '',
      departmentId: '',
      role: UserRole.EMPLOYEE,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setForm({
      employeeCode: emp.employeeCode,
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      password: '',
      phoneNumber: emp.phoneNumber || '',
      joinDate: emp.joinDate.split('T')[0],
      position: emp.position || '',
      departmentId: emp.departmentId || '',
      role: emp.role,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    setError('');
    setIsSubmitting(true);

    try {
      if (editingEmployee) {
        await employeeApi.update(editingEmployee.id, {
          employeeCode: form.employeeCode,
          firstName: form.firstName,
          lastName: form.lastName,
          phoneNumber: form.phoneNumber || undefined,
          joinDate: form.joinDate,
          position: form.position || undefined,
          departmentId: form.departmentId || undefined,
          role: form.role,
        });
        setSuccess('Employee updated successfully');
      } else {
        await employeeApi.create(form);
        setSuccess('Employee created successfully');
      }
      setIsModalOpen(false);
      loadEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (emp: Employee) => {
    try {
      if (emp.status === EmployeeStatus.ACTIVE) {
        await employeeApi.deactivate(emp.id);
        setSuccess('Employee deactivated');
      } else {
        await employeeApi.activate(emp.id);
        setSuccess('Employee activated');
      }
      loadEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    }
  };

  const columns = [
    { key: 'employeeCode', header: 'Code', width: '100px' },
    { key: 'fullName', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'departmentName', header: 'Department', render: (e: Employee) => e.departmentName || '-' },
    { key: 'position', header: 'Position', render: (e: Employee) => e.position || '-' },
    {
      key: 'status',
      header: 'Status',
      render: (e: Employee) => (
        <span className={`status-tag status-${e.status}`}>{e.status}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (e: Employee) => (
        <div className="action-buttons">
          <Button size="sm" variant="ghost" onClick={() => openEditModal(e)}>
            Edit
          </Button>
          <Button
            size="sm"
            variant={e.status === EmployeeStatus.ACTIVE ? 'danger' : 'secondary'}
            onClick={() => handleToggleStatus(e)}
          >
            {e.status === EmployeeStatus.ACTIVE ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="employees-page">
      <header className="page-header">
        <div>
          <h1>Employee Management</h1>
          <p>Manage employee data and accounts</p>
        </div>
        <Button onClick={openCreateModal}>+ Add Employee</Button>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <Card>
        <div className="filters">
          <Input
            placeholder="Search by name, code, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={employees?.items || []}
          keyExtractor={(e) => e.id}
          isLoading={isLoading}
          emptyMessage="No employees found"
        />

        {employees && employees.totalPages > 1 && (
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
              Page {page} of {employees.totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page === employees.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEmployee ? 'Edit Employee' : 'Add Employee'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              {editingEmployee ? 'Update' : 'Create'}
            </Button>
          </>
        }
      >
        <div className="form-grid">
          <Input
            label="Employee Code"
            value={form.employeeCode}
            onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
            required
            fullWidth
          />
          <Input
            label="First Name"
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            required
            fullWidth
          />
          <Input
            label="Last Name"
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            required
            fullWidth
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            disabled={!!editingEmployee}
            fullWidth
          />
          {!editingEmployee && (
            <Input
              label="Password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              fullWidth
            />
          )}
          <Input
            label="Phone Number"
            value={form.phoneNumber}
            onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
            fullWidth
          />
          <Input
            label="Join Date"
            type="date"
            value={form.joinDate}
            onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
            required
            fullWidth
          />
          <Input
            label="Position"
            value={form.position}
            onChange={(e) => setForm({ ...form, position: e.target.value })}
            fullWidth
          />
          <div className="input-wrapper full-width">
            <label className="input-label">Department</label>
            <select
              className="input"
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            >
              <option value="">Select Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="input-wrapper full-width">
            <label className="input-label">Role</label>
            <select
              className="input"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
            >
              <option value={UserRole.EMPLOYEE}>Employee</option>
              <option value={UserRole.HR}>HR</option>
              <option value={UserRole.ADMIN}>Admin</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
