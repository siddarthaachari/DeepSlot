import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  FileText,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  Building2,
  QrCode,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

import { fetchMyAppointments, isMernApi } from '../lib/api';

import type { Appointment, DashboardStats } from '../types';
import { format } from 'date-fns';

export default function CitizenDashboard() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
    upcomingAppointments: 0,
    totalPayments: 0,
  });
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>([]);

  useEffect(() => {
    if (profile) {
      fetchDashboardData();
    }
  }, [profile]);

async function fetchDashboardData() {
  if (!profile) return;

  try {
    let appointments: Appointment[] = [];

    if (isMernApi) {
      appointments = await fetchMyAppointments();
    }

    const upcoming = appointments
      .filter(
        (a) =>
          (a.status === 'confirmed' || a.status === 'payment_pending') &&
          new Date(a.scheduled_date) >= new Date()
      )
      .slice(0, 3);

    const recent = appointments
      .filter(
        (a) =>
          a.status === 'completed' ||
          a.status === 'cancelled' ||
          a.status === 'rejected'
      )
      .slice(0, 5);

    setUpcomingAppointments(upcoming);
    setRecentAppointments(recent);

    setStats({
      totalAppointments: appointments.length,

      pendingAppointments: appointments.filter(
        (a) =>
          a.status === 'pending' ||
          a.status === 'payment_pending'
      ).length,

      completedAppointments: appointments.filter(
        (a) => a.status === 'completed'
      ).length,

      upcomingAppointments: upcoming.length,

      totalPayments: appointments.filter(
        (a) =>
          a.status === 'completed' ||
          a.status === 'confirmed'
      ).length,
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
  } finally {
    setLoading(false);
  }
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-secondary-900 dark:text-white">
          Welcome back, {profile?.full_name?.split(' ')[0] || 'User'}!
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-2">
          Here's an overview of your property registration activities
        </p>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid md:grid-cols-3 gap-4 mb-8"
      >
        <Link
          to="/book"
          className="card-hover p-6 group"
        >
          <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <h3 className="font-semibold text-secondary-900 dark:text-white mb-1">
            Book Appointment
          </h3>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            Schedule a new property registration appointment
          </p>
        </Link>

        <Link
          to="/appointments"
          className="card-hover p-6 group"
        >
          <div className="w-12 h-12 rounded-xl bg-accent-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <h3 className="font-semibold text-secondary-900 dark:text-white mb-1">
            My Appointments
          </h3>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            View and manage your appointments
          </p>
        </Link>

        <Link
          to="/documents"
          className="card-hover p-6 group"
        >
          <div className="w-12 h-12 rounded-xl bg-warning-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <h3 className="font-semibold text-secondary-900 dark:text-white mb-1">
            Documents
          </h3>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            Upload and manage your documents
          </p>
        </Link>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
      >
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <Calendar className="w-8 h-8 text-primary-500" />
            <span className="text-sm font-medium text-success-600">+{stats.upcomingAppointments}</span>
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats.totalAppointments}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Total Appointments</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <Clock className="w-8 h-8 text-warning-500" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats.pendingAppointments}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Pending</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <CheckCircle className="w-8 h-8 text-success-500" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats.completedAppointments}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Completed</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-8 h-8 text-accent-500" />
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">
            {stats.upcomingAppointments}
          </p>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">Upcoming</p>
        </div>
      </motion.div>

      {/* Upcoming Appointments */}
      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                Upcoming Appointments
              </h2>
              <Link
                to="/appointments"
                className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1"
              >
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {upcomingAppointments.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-secondary-300 mx-auto mb-3" />
                <p className="text-secondary-600 dark:text-secondary-400">
                  No upcoming appointments
                </p>
                <Link to="/book" className="btn-primary mt-4 inline-flex items-center gap-2">
                  Book Now
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50 border border-secondary-100 dark:border-secondary-700"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Building2 className="w-4 h-4 text-primary-500" />
                          <span className="font-medium text-secondary-900 dark:text-white">
                            {appointment.office?.name}
                          </span>
                        </div>
                        <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-1">
                          {appointment.service?.name}
                        </p>
                        <div className="flex items-center gap-2 text-sm text-secondary-500">
                          <Calendar className="w-4 h-4" />
                          <span>{format(new Date(appointment.scheduled_date), 'MMM dd, yyyy')}</span>
                          <Clock className="w-4 h-4 ml-2" />
                          <span>{appointment.scheduled_time}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={getStatusBadge(appointment.status)}>
                          {appointment.status.replace('_', ' ')}
                        </span>
                        {appointment.qr_code && (
                          <Link
                            to={`/appointment/${appointment.id}`}
                            className="p-2 rounded-lg bg-primary-100 dark:bg-primary-900/30 text-primary-600"
                          >
                            <QrCode className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                Recent Activity
              </h2>
              <Link
                to="/appointments"
                className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1"
              >
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {recentAppointments.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-secondary-300 mx-auto mb-3" />
                <p className="text-secondary-600 dark:text-secondary-400">
                  No recent activity
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentAppointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-secondary-50 dark:hover:bg-secondary-800/50 transition-colors"
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      appointment.status === 'completed'
                        ? 'bg-success-100 text-success-600'
                        : 'bg-error-100 text-error-600'
                    }`}>
                      {appointment.status === 'completed' ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        <AlertCircle className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-secondary-900 dark:text-white">
                        {appointment.service?.name}
                      </p>
                      <p className="text-sm text-secondary-500">
                        {format(new Date(appointment.created_at), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <span className={getStatusBadge(appointment.status)}>
                      {appointment.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
