import { useState, useEffect } from 'react';
import {
  departmentApi,
  type Department,
  type CreateDepartmentRequest,
} from '../lib/api';
import { Card, Button, Input, DataTable, Modal } from '../components';
import './Departments.css';

export function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form
  const [form, setForm] = useState<CreateDepartmentRequest>({
    code: '',
    name: '',
    description: '',
  });

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    setIsLoading(true);
    try {
      const data = await departmentApi.getAll();
      setDepartments(data);
    } catch (err) {
      setError('Failed to load departments');
    } finally {
      setIsLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingDept(null);
    setForm({ code: '', name: '', description: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (dept: Department) => {
    setEditingDept(dept);
    setForm({
      code: dept.code,
      name: dept.name,
      description: dept.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    setError('');
    setIsSubmitting(true);

    try {
      if (editingDept) {
        await departmentApi.update(editingDept.id, form);
        setSuccess('Department updated successfully');
      } else {
        await departmentApi.create(form);
        setSuccess('Department created successfully');
      }
      setIsModalOpen(false);
      loadDepartments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async (dept: Department) => {
    if (!confirm(`Are you sure you want to deactivate ${dept.name}?`)) return;

    try {
      await departmentApi.deactivate(dept.id);
      setSuccess('Department deactivated');
      loadDepartments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    }
  };

  const columns = [
    { key: 'code', header: 'Code', width: '100px' },
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: (d: Department) => d.description || '-' },
    { key: 'employeeCount', header: 'Employees', width: '100px' },
    {
      key: 'isActive',
      header: 'Status',
      render: (d: Department) => (
        <span className={`status-tag ${d.isActive ? 'status-active' : 'status-inactive'}`}>
          {d.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (d: Department) => (
        <div className="action-buttons">
          <Button size="sm" variant="ghost" onClick={() => openEditModal(d)}>
            Edit
          </Button>
          {d.isActive && (
            <Button size="sm" variant="danger" onClick={() => handleDeactivate(d)}>
              Deactivate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="departments-page">
      <header className="page-header">
        <div>
          <h1>Department Management</h1>
          <p>Manage company departments</p>
        </div>
        <Button onClick={openCreateModal}>+ Add Department</Button>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <Card>
        <DataTable
          columns={columns}
          data={departments}
          keyExtractor={(d) => d.id}
          isLoading={isLoading}
          emptyMessage="No departments found"
        />
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDept ? 'Edit Department' : 'Add Department'}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              {editingDept ? 'Update' : 'Create'}
            </Button>
          </>
        }
      >
        <div className="form-stack">
          <Input
            label="Code"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="e.g., IT, HR, FIN"
            required
            fullWidth
          />
          <Input
            label="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Information Technology"
            required
            fullWidth
          />
          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional description"
            fullWidth
          />
        </div>
      </Modal>
    </div>
  );
}
