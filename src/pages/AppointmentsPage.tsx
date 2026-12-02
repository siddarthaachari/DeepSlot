import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  Building2,
  FileText,
  Search,
  Filter,
  ChevronDown,
  AlertCircle,
  QrCode,
  Eye,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { fetchMyAppointments, isMernApi } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { Appointment, Office, Service } from '../types';
import { format } from 'date-fns';

type AppointmentWithDetails = Appointment & { office: Office; service: Service };

export default function AppointmentsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<AppointmentWithDetails[]>([]);
  const [filteredAppointments, setFilteredAppointments] = useState<AppointmentWithDetails[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    if (profile) {
      fetchAppointments();
    }
  }, [profile]);

  useEffect(() => {
    filterAppointments();
  }, [appointments, searchTerm, statusFilter]);

  async function fetchAppointments() {
    if (!profile) return;

    try {
      if (isMernApi) {
        const appointments = await fetchMyAppointments();
        setAppointments(appointments as AppointmentWithDetails[]);
      } else {
        const { data, error } = await supabase
          .from('appointments')
          .select(`
            *,
            office:offices(*),
            service:services(*)
          `)
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setAppointments((data || []) as AppointmentWithDetails[]);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  }

  function filterAppointments() {
    let filtered = [...appointments];

    if (searchTerm) {
      filtered = filtered.filter(
        (a) =>
          a.booking_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.service?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.office?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.scheduled_date.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.scheduled_time.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((a) => a.status === statusFilter);
    }

    setFilteredAppointments(filtered);
  }

  const getStatusBadge = (status: string) => {
    const statusClasses: Record<string, string> = {
      pending: 'badge-warning',
      confirmed: 'badge-primary',
      payment_pending: 'badge-warning',
      completed: 'badge-success',
      cancelled: 'badge-error',
      rejected: 'badge-error',
    };
    return statusClasses[status] || 'badge-primary';
  };

  const statuses = [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'payment_pending', label: 'Payment Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-secondary-900 dark:text-white">
          My Appointments
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-2">
          View and manage all your property registration appointments
        </p>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-4 mb-6"
      >
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Search by booking ID, service, or office..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-12"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field pl-12 pr-10 appearance-none cursor-pointer"
            >
              {statuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400 pointer-events-none" />
          </div>
        </div>
      </motion.div>

      {/* Appointments List */}
      {filteredAppointments.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="card p-12 text-center"
        >
          <Calendar className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
            No Appointments Found
          </h3>
          <p className="text-secondary-600 dark:text-secondary-400 mb-6">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : "You haven't booked any appointments yet"}
          </p>
          {!searchTerm && statusFilter === 'all' && (
            <Link to="/book" className="btn-primary inline-flex items-center gap-2">
              Book Your First Appointment
            </Link>
          )}
        </motion.div>
      ) : (
        <div className="space-y-4">
          {filteredAppointments.map((appointment, index) => (
            <motion.div
              key={appointment.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="card p-6"
            >
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-mono text-sm text-secondary-500">
                      {appointment.booking_id}
                    </span>
                    <span className={getStatusBadge(appointment.status)}>
                      {appointment.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-2">
                    <FileText className="w-5 h-5 text-primary-500" />
                    <span className="font-semibold text-secondary-900 dark:text-white">
                      {appointment.service?.name}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                      <Building2 className="w-4 h-4" />
                      <span>{appointment.office?.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {format(new Date(appointment.scheduled_date), 'MMM dd, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                      <Clock className="w-4 h-4" />
                      <span>{appointment.scheduled_time}</span>
                    </div>
                    <div className="text-secondary-500">
                      Created: {format(new Date(appointment.created_at), 'MMM dd, yyyy')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {(appointment.status === 'confirmed' || appointment.status === 'completed') && (
                    <Link
                      to={`/appointment/${appointment.id}`}
                      className="btn-ghost flex items-center gap-2"
                    >
                      <QrCode className="w-5 h-5" />
                      <span className="hidden sm:inline">QR Code</span>
                    </Link>
                  )}
                  <Link
                    to={`/appointment/${appointment.id}`}
                    className="btn-primary flex items-center gap-2"
                  >
                    <Eye className="w-5 h-5" />
                    <span>View</span>
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
