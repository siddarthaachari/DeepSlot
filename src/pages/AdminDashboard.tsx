import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Building2,
  Calendar,
  TrendingUp,
  DollarSign,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  UserPlus,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

interface Stats {
  totalUsers: number;
  totalOfficers: number;
  totalOffices: number;
  totalAppointments: number;
  pendingAppointments: number;
  completedAppointments: number;
  totalRevenue: number;
  todayAppointments: number;
}

interface ChartData {
  name: string;
  value: number;
}

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalOfficers: 0,
    totalOffices: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
    totalRevenue: 0,
    todayAppointments: 0,
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [serviceStats, setServiceStats] = useState<ChartData[]>([]);

  useEffect(() => {
    if (profile?.role === 'admin') {
      fetchDashboardData();
    }
  }, [profile]);

  async function fetchDashboardData() {
    try {
      // Get all stats in parallel
      const [
        usersCount,
        officersCount,
        officesCount,
        appointmentsData,
        paymentsData,
      ] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('officers').select('id', { count: 'exact', head: true }),
        supabase.from('offices').select('id', { count: 'exact', head: true }),
        supabase.from('appointments').select('id, status, created_at, service_id'),
        supabase.from('payments').select('amount').eq('status', 'completed'),
      ]);

      const today = new Date().toISOString().split('T')[0];

      const { count: todayCount } = await supabase
        .from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('scheduled_date', today);

      // Calculate stats
      const totalRevenue = paymentsData.data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;
      const pendingAppointments = appointmentsData.data?.filter((a) =>
        a.status === 'pending' || a.status === 'payment_pending' || a.status === 'confirmed'
      ).length || 0;
      const completedAppointments = appointmentsData.data?.filter((a) =>
        a.status === 'completed'
      ).length || 0;

      setStats({
        totalUsers: usersCount.count || 0,
        totalOfficers: officersCount.count || 0,
        totalOffices: officesCount.count || 0,
        totalAppointments: appointmentsData.data?.length || 0,
        pendingAppointments,
        completedAppointments,
        totalRevenue,
        todayAppointments: todayCount || 0,
      });

      // Recent activity
      const { data: recent } = await supabase
        .from('appointments')
        .select(`
          id,
          booking_id,
          status,
          created_at,
          service:services(name),
          profile:profiles!appointments_user_id_fkey(full_name)
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      setRecentActivity(recent || []);

      // Service stats
      const { data: services } = await supabase
        .from('services')
        .select('name');

      if (services && appointmentsData.data) {
        const serviceCounts = services.map((s) => ({
          name: s.name,
          value: appointmentsData.data?.filter((a) =>
            a.service_id === appointmentsData.data?.find(() => true)?.service_id
          ).length || 0,
        }));
        setServiceStats(serviceCounts.slice(0, 5));
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      color: 'primary',
      link: '/admin/users',
    },
    {
      title: 'Total Officers',
      value: stats.totalOfficers,
      icon: Calendar,
      color: 'accent',
      link: '/admin/officers',
    },
    {
      title: 'Total Offices',
      value: stats.totalOffices,
      icon: Building2,
      color: 'warning',
      link: '/admin/offices',
    },
    {
      title: "Today's Appointments",
      value: stats.todayAppointments,
      icon: Clock,
      color: 'primary',
    },
    {
      title: 'Pending',
      value: stats.pendingAppointments,
      icon: AlertCircle,
      color: 'warning',
    },
    {
      title: 'Completed',
      value: stats.completedAppointments,
      icon: CheckCircle,
      color: 'success',
    },
    {
      title: 'Total Revenue',
      value: `Rs. ${stats.totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      color: 'accent',
    },
    {
      title: 'Total Appointments',
      value: stats.totalAppointments,
      icon: FileText,
      color: 'primary',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-secondary-900 dark:text-white">
          Admin Dashboard
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-2">
          Overview of DeepSlot platform statistics and management
        </p>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
      >
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          const colorClasses: Record<string, string> = {
            primary: 'text-primary-500',
            accent: 'text-accent-500',
            warning: 'text-warning-500',
            success: 'text-success-500',
          };

          return (
            <Link
              key={index}
              to={stat.link || '#'}
              className={`stat-card ${!stat.link ? 'cursor-default' : ''}`}
            >
              <div className="flex items-center justify-between mb-4">
                <Icon className={`w-8 h-8 ${colorClasses[stat.color]}`} />
                {stat.link && <TrendingUp className="w-4 h-4 text-success-500" />}
              </div>
              <p className="text-2xl font-bold text-secondary-900 dark:text-white">
                {stat.value}
              </p>
              <p className="text-sm text-secondary-600 dark:text-secondary-400">
                {stat.title}
              </p>
            </Link>
          );
        })}
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid md:grid-cols-3 gap-4 mb-8"
      >
        <Link to="/admin/offices" className="card-hover p-6 group">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center group-hover:scale-110 transition-transform">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-secondary-900 dark:text-white">
                Manage Offices
              </h3>
              <p className="text-sm text-secondary-600 dark:text-secondary-400">
                Add, edit, or remove offices
              </p>
            </div>
          </div>
        </Link>

        <Link to="/admin/officers" className="card-hover p-6 group">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-accent-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <UserPlus className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-secondary-900 dark:text-white">
                Manage Officers
              </h3>
              <p className="text-sm text-secondary-600 dark:text-secondary-400">
                Assign officers to offices
              </p>
            </div>
          </div>
        </Link>

        <Link to="/admin/slots" className="card-hover p-6 group">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-secondary-900 dark:text-white">
                Manage Slots
              </h3>
              <p className="text-sm text-secondary-600 dark:text-secondary-400">
                Create and manage time slots
              </p>
            </div>
          </div>
        </Link>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="grid lg:grid-cols-2 gap-6"
      >
        <div className="card p-6">
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-6">
            Recent Activity
          </h2>
          <div className="space-y-4">
            {recentActivity.slice(0, 8).map((activity, index) => (
              <div
                key={index}
                className="flex items-center gap-4 p-3 rounded-lg hover:bg-secondary-50 dark:hover:bg-secondary-800/50 transition-colors"
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  activity.status === 'completed' ? 'bg-success-100 text-success-600' :
                  activity.status === 'cancelled' ? 'bg-error-100 text-error-600' :
                  'bg-warning-100 text-warning-600'
                }`}>
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-secondary-900 dark:text-white truncate">
                    {activity.profile?.full_name || 'Unknown User'}
                  </p>
                  <p className="text-sm text-secondary-500">
                    {activity.service?.name || 'Service'}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`badge ${
                    activity.status === 'completed' ? 'badge-success' :
                    activity.status === 'cancelled' ? 'badge-error' :
                    'badge-warning'
                  }`}>
                    {activity.status}
                  </span>
                  <p className="text-xs text-secondary-500 mt-1">
                    {new Date(activity.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Overview */}
        <div className="card p-6">
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-6">
            System Overview
          </h2>
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-secondary-600 dark:text-secondary-400">
                  Completion Rate
                </span>
                <span className="font-semibold text-secondary-900 dark:text-white">
                  {stats.totalAppointments > 0
                    ? Math.round((stats.completedAppointments / stats.totalAppointments) * 100)
                    : 0}%
                </span>
              </div>
              <div className="w-full h-3 bg-secondary-100 dark:bg-secondary-800 rounded-full overflow-hidden">
                <div
                  className="h-full gradient-bg rounded-full transition-all duration-500"
                  style={{
                    width: stats.totalAppointments > 0
                      ? `${(stats.completedAppointments / stats.totalAppointments) * 100}%`
                      : '0%',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-secondary-600 dark:text-secondary-400">
                  Active Offices
                </span>
                <span className="font-semibold text-secondary-900 dark:text-white">
                  {stats.totalOffices}
                </span>
              </div>
              <div className="w-full h-3 bg-secondary-100 dark:bg-secondary-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-500 rounded-full"
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-secondary-600 dark:text-secondary-400">
                  Officers Assigned
                </span>
                <span className="font-semibold text-secondary-900 dark:text-white">
                  {stats.totalOfficers}
                </span>
              </div>
              <div className="w-full h-3 bg-secondary-100 dark:bg-secondary-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-warning-500 rounded-full"
                  style={{ width: `${Math.min((stats.totalOfficers / (stats.totalOffices * 2)) * 100, 100)}%` }}
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-primary-50 dark:bg-primary-900/30 mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">
                    Today's Revenue
                  </p>
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                    Rs. {stats.totalRevenue.toLocaleString()}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-primary-500 opacity-30" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
