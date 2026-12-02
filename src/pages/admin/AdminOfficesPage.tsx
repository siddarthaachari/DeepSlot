import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Plus,
  Search,
  Edit,
  Trash2,
  MapPin,
  Phone,
  Mail,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { Office } from '../../types';
import { format } from 'date-fns';

export default function AdminOfficesPage() {
  const [loading, setLoading] = useState(true);
  const [offices, setOffices] = useState<Office[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingOffice, setEditingOffice] = useState<Office | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    district: '',
    state: 'Andhra Pradesh',
    pincode: '',
    phone: '',
    email: '',
  });

  useEffect(() => {
    fetchOffices();
  }, []);

  async function fetchOffices() {
  try {
    setLoading(true);

    const token = localStorage.getItem('mern_token');

    if (!token) {
      throw new Error('Admin session expired. Please login again.');
    }

    const API_BASE =
      import.meta.env.VITE_API_URL ||
      'http://localhost:5000';

    const response = await fetch(
      `${API_BASE}/api/admin/offices/stats`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || 'Failed to load offices'
      );
    }

    setOffices(data);
  } catch (error: any) {
    console.error(
      'Error fetching offices:',
      error
    );

    toast.error(
      error?.message ||
        'Failed to load offices'
    );
  } finally {
    setLoading(false);
  }
}

  async function handleSubmit(e: React.FormEvent) {
  e.preventDefault();

  try {
    setSaving(true);

    const token = localStorage.getItem('mern_token');

    if (!token) {
      throw new Error('Admin session expired. Please login again.');
    }

    const API_BASE =
      import.meta.env.VITE_API_URL ||
      'http://localhost:5000';

    const url = editingOffice
      ? `${API_BASE}/api/admin/offices/${editingOffice.id}`
      : `${API_BASE}/api/admin/offices`;

    const method = editingOffice ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        name: formData.name,
        code: formData.code,
        address: formData.address,
        district: formData.district,
        state: formData.state,
        pincode: formData.pincode,
        phone: formData.phone,
        email: formData.email,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || 'Failed to save office'
      );
    }

    toast.success(
      editingOffice
        ? 'Office updated successfully'
        : 'Office added successfully'
    );

    setShowModal(false);
    setEditingOffice(null);

    setFormData({
      name: '',
      code: '',
      address: '',
      district: '',
      state: '',
      pincode: '',
      phone: '',
      email: '',
    });

    await fetchOffices();

  } catch (error: any) {
    console.error('Office save error:', error);

    toast.error(
      error?.message || 'Failed to save office'
    );
  } finally {
    setSaving(false);
  }
}

  const handleEdit = (office: Office) => {
  setEditingOffice(office);

  setFormData({
    name: office.name || '',
    code: office.code || '',
    address: office.address || '',
    district: office.district || '',
    state: office.state || '',
    pincode: office.pincode || '',
    phone: office.phone || '',
    email: office.email || '',
  });

  setShowModal(true);
};

  async function handleDelete(id: string) {
  try {
    const confirmed = window.confirm(
      'Are you sure you want to deactivate this office?'
    );

    if (!confirmed) return;

    const token = localStorage.getItem('mern_token');

    if (!token) {
      throw new Error(
        'Admin session expired. Please login again.'
      );
    }

    const API_BASE =
      import.meta.env.VITE_API_URL ||
      'http://localhost:5000';

    const response = await fetch(
      `${API_BASE}/api/admin/offices/${id}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || 'Failed to deactivate office'
      );
    }

    toast.success(
      'Office deactivated successfully'
    );

    await fetchOffices();

  } catch (error: any) {
    console.error(
      'Office delete error:',
      error
    );

    toast.error(
      error?.message ||
        'Failed to deactivate office'
    );
  }
}

  const filteredOffices = offices.filter(
    (office) =>
      office.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      office.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      office.district.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-3xl font-display font-bold text-secondary-900 dark:text-white">
            Manage Offices
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Add, edit, and manage Sub-Registrar offices
          </p>
        </div>
        <button
          onClick={() => {
            setEditingOffice(null);
            setFormData({
              name: '',
              code: '',
              address: '',
              district: '',
              state: 'Andhra Pradesh',
              pincode: '',
              phone: '',
              email: '',
            });
            setShowModal(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Office
        </button>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-4 mb-6"
      >
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
          <input
            type="text"
            placeholder="Search offices..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12"
          />
        </div>
      </motion.div>

      {/* Offices List */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOffices.map((office, index) => (
          <motion.div
            key={office.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="card p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-secondary-900 dark:text-white">
                    {office.name}
                  </h3>
                  <p className="text-xs text-secondary-500">{office.code}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleEdit(office)}
                  className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
                >
                  <Edit className="w-4 h-4 text-secondary-500" />
                </button>
                <button
                  onClick={() => handleDelete(office.id)}
                  className="p-2 rounded-lg hover:bg-error-50 dark:hover:bg-error-900/20"
                >
                  <Trash2 className="w-4 h-4 text-error-500" />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2 text-secondary-600 dark:text-secondary-400">
                <MapPin className="w-4 h-4 mt-0.5" />
                <span>{office.address}</span>
              </div>
              <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                <span>{office.district}, {office.state} - {office.pincode}</span>
              </div>
              {office.phone && (
                <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                  <Phone className="w-4 h-4" />
                  <span>{office.phone}</span>
                </div>
              )}
              {office.email && (
                <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                  <Mail className="w-4 h-4" />
                  <span>{office.email}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-secondary-100 dark:border-secondary-800">
              <span className={`text-xs font-medium ${
                office.is_active ? 'text-success-600' : 'text-error-600'
              }`}>
                {office.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                {editingOffice ? 'Edit Office' : 'Add New Office'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    Office Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    Code
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                  Address
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    District
                  </label>
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    State
                  </label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-ghost flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1">
                  {editingOffice ? 'Update Office' : 'Create Office'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
