import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  FileText,
  CheckCircle,
  AlertCircle,
  Users,
  Search,
  QrCode,
  Eye,
  Check,
  X,
  Building2,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { fetchOfficerAppointments, fetchOfficeById, isMernApi } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { Appointment, Document, Office, Service, Profile } from '../types';
import { format } from 'date-fns';

type AppointmentWithDetails = Appointment & {
  office: Office;
  service: Service;
  profile: Profile;
  documents?: Document[];
};

export default function OfficerDashboard() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assignedOffice, setAssignedOffice] = useState<Office | null>(null);
  const [todayAppointments, setTodayAppointments] = useState<AppointmentWithDetails[]>([]);
  const [pendingVerifications, setPendingVerifications] = useState<AppointmentWithDetails[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentWithDetails | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (profile?.office_id) {
      fetchOfficeDetails();
    }
  }, [profile?.office_id]);

  useEffect(() => {
    if (profile) {
      fetchDashboardData();
    }
  }, [profile]);

  async function fetchOfficeDetails() {
    if (!profile?.office_id) return;

    try {
      const office = await fetchOfficeById(profile.office_id);
      setAssignedOffice(office);
    } catch (error) {
      console.error('Error fetching office details:', error);
    }
  }

  async function fetchDashboardData() {
    if (!profile) return;

    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      let allAppointments: AppointmentWithDetails[] = [];

      if (isMernApi) {
        allAppointments = await fetchOfficerAppointments();
      } else {
        // Get officer record
        const { data: officerData } = await supabase
          .from('officers')
          .select('*')
          .eq('user_id', profile.id)
          .maybeSingle();

        if (!officerData) {
          setLoading(false);
          return;
        }

        const { data: appointmentData } = await supabase
          .from('appointments')
          .select(`
            *,
            office:offices(*),
            service:services(*),
            profile:profiles!appointments_user_id_fkey(*)
          `)
          .eq('officer_id', officerData.id)
          .order('scheduled_date');

        if (appointmentData) {
          allAppointments = appointmentData as AppointmentWithDetails[];
        }
      }

    const todayList = allAppointments.filter(
  (appointment) => appointment.scheduled_date === today
);

const pendingList = allAppointments.filter(
  (appointment) =>
    appointment.status === 'confirmed' &&
    appointment.scheduled_date === today
);

      setTodayAppointments(todayList);
      setPendingVerifications(pendingList);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  const handleCompleteAppointment = async (appointmentId: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status: 'completed' })
        .eq('id', appointmentId);

      if (error) throw error;

      // Create notification
      const appointment = todayAppointments.find((a) => a.id === appointmentId);
      if (appointment) {
        await supabase.from('notifications').insert({
          user_id: appointment.user_id,
          title: 'Registration Completed',
          message: `Your appointment ${appointment.booking_id} has been completed successfully.`,
          type: 'booking',
          reference_id: appointment.id,
          reference_type: 'appointment',
        });
      }

      fetchDashboardData();
    } catch (error) {
      console.error('Error completing appointment:', error);
    }
  };

  const handleRejectAppointment = async (appointmentId: string, reason: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status: 'rejected', notes: reason })
        .eq('id', appointmentId);

      if (error) throw error;

      fetchDashboardData();
    } catch (error) {
      console.error('Error rejecting appointment:', error);
    }
  };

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
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-secondary-900 dark:text-white">
          Officer Dashboard
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-2">
          Manage appointments and verify documents
        </p>
        {profile?.office_id && assignedOffice && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-6 mt-6 border-2 border-primary-500 dark:border-primary-400 bg-primary-50 dark:bg-primary-900/20"
          >
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-primary-600 dark:text-primary-400">
                      Assigned Sub-Registrar Office
                    </p>
                    <h2 className="text-2xl font-bold text-secondary-900 dark:text-white">
                      {assignedOffice.name}
                    </h2>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 mt-4">
                  <div className="flex items-center gap-2 text-secondary-700 dark:text-secondary-300">
                    <MapPin className="w-4 h-4 text-primary-600 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-secondary-500 dark:text-secondary-400">Address</p>
                      <p className="font-medium">{assignedOffice.address}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-secondary-700 dark:text-secondary-300">
                    <MapPin className="w-4 h-4 text-primary-600 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-secondary-500 dark:text-secondary-400">District</p>
                      <p className="font-medium">
                        {assignedOffice.district}, {assignedOffice.state} {assignedOffice.pincode}
                      </p>
                    </div>
                  </div>

                  {assignedOffice.phone && (
                    <div className="flex items-center gap-2 text-secondary-700 dark:text-secondary-300">
                      <Phone className="w-4 h-4 text-primary-600 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-secondary-500 dark:text-secondary-400">Phone</p>
                        <p className="font-medium">{assignedOffice.phone}</p>
                      </div>
                    </div>
                  )}

                  {assignedOffice.email && (
                    <div className="flex items-center gap-2 text-secondary-700 dark:text-secondary-300">
                      <Mail className="w-4 h-4 text-primary-600 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-secondary-500 dark:text-secondary-400">Email</p>
                        <p className="font-medium text-sm">{assignedOffice.email}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
      >
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <Calendar className="w-8 h-8 text-primary-500" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {todayAppointments.length}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Today's Appointments</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <Clock className="w-8 h-8 text-warning-500" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {todayAppointments.filter((a) => a.status === 'confirmed').length}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Pending Today</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <FileText className="w-8 h-8 text-accent-500" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {pendingVerifications.length}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Pending Verifications</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <CheckCircle className="w-8 h-8 text-success-500" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {todayAppointments.filter((a) => a.status === 'completed').length}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Completed Today</p>
        </div>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card p-4 mb-6"
      >
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
          <input
            type="text"
            placeholder="Search by booking ID or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12"
          />
        </div>
      </motion.div>

      {/* Today's Appointments */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-8"
      >
        <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-4">
          Today's Appointments
        </h2>
        {todayAppointments.length === 0 ? (
          <div className="card p-8 text-center">
            <Calendar className="w-12 h-12 text-secondary-300 mx-auto mb-3" />
            <p className="text-secondary-600 dark:text-secondary-400">
              No appointments scheduled for today
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {todayAppointments.map((appointment, index) => (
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
                        {appointment.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mb-2">
                      <Users className="w-5 h-5 text-primary-500" />
                      <span className="font-semibold text-secondary-900 dark:text-white">
                        {appointment.profile?.full_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-secondary-600 dark:text-secondary-400">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        <span>{appointment.service?.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{appointment.scheduled_time}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {appointment.qr_code && (
                      <div className="p-2 rounded-lg bg-primary-100 dark:bg-primary-900/30">
                        <QrCode className="w-5 h-5 text-primary-600" />
                      </div>
                    )}
                    {appointment.status === 'confirmed' && (
                      <>
                        <button
                          onClick={() => handleCompleteAppointment(appointment.id)}
                          className="btn-primary flex items-center gap-2"
                        >
                          <Check className="w-5 h-5" />
                          Complete
                        </button>
                        <button
                          onClick={() => handleRejectAppointment(appointment.id, 'Documents invalid')}
                          className="btn-ghost text-error-500 flex items-center gap-2"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Pending Verifications */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-4">
          Pending Verifications
        </h2>
        {pendingVerifications.length === 0 ? (
          <div className="card p-8 text-center">
            <CheckCircle className="w-12 h-12 text-success-500 mx-auto mb-3" />
            <p className="text-secondary-600 dark:text-secondary-400">
              All appointments verified
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {pendingVerifications.map((appointment, index) => (
              <motion.div
                key={appointment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="card p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-secondary-900 dark:text-white">
                      {appointment.profile?.full_name}
                    </p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      {appointment.service?.name}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-secondary-500">
                      <Calendar className="w-3 h-3" />
                      <span>{format(new Date(appointment.scheduled_date), 'MMM dd, yyyy')}</span>
                      <Clock className="w-4 h-4 ml-2" />
                      <span>{appointment.scheduled_time}</span>
                    </div>
                  </div>
                  <Link
                    to={`/appointment/${appointment.id}`}
                    className="btn-ghost flex items-center gap-2"
                  >
                    <Eye className="w-5 h-5" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
