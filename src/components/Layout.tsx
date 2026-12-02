import { ReactNode, useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Calendar,
  FileText,
  User,
  Bell,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  Building2,
  Users,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LocationAccess from './LocationAccess';

interface LayoutProps {
  children: ReactNode;
}

const citizenLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/book', icon: Calendar, label: 'Book Appointment' },
  { to: '/appointments', icon: FileText, label: 'My Appointments' },
  { to: '/documents', icon: FileText, label: 'Documents' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
];

const officerLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/verify', icon: FileText, label: 'Verify Documents' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
];

const adminLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/admin/offices', icon: Building2, label: 'Offices' },
  { to: '/admin/users', icon: Users, label: 'Users' },
  { to: '/admin/officers', icon: User, label: 'Officers' },
  { to: '/admin/slots', icon: Calendar, label: 'Slots' },
  { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
];

export default function Layout({ children }: LayoutProps) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  type Theme = 'light' | 'dark' | 'night';
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    // read persisted theme or system preference on mount
    const saved = localStorage.getItem('theme') as Theme | null;
    if (saved) {
      setTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove('dark', 'night');
    if (theme === 'dark') document.documentElement.classList.add('dark');
    if (theme === 'night') document.documentElement.classList.add('night');
    // persist
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
  const fetchUnreadCount = async () => {
    const token = localStorage.getItem('mern_token');

    if (!token || !profile) {
      setUnreadCount(0);
      return;
    }

    try {
      const API_BASE =
        (import.meta.env.VITE_API_URL as string) ||
        'http://localhost:5000';

      const response = await fetch(
        `${API_BASE}/api/notifications/unread-count`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        setUnreadCount(0);
        return;
      }

      const data = await response.json();
      setUnreadCount(Number(data.count) || 0);
    } catch (error) {
      console.error('Failed to fetch notification count:', error);
      setUnreadCount(0);
    }
  };

  fetchUnreadCount();

  // Check for new notifications every 30 seconds
  const interval = setInterval(fetchUnreadCount, 30000);

  return () => clearInterval(interval);
}, [profile, location.pathname]);

  const links = profile?.role === 'admin' ? adminLinks
    : profile?.role === 'officer' ? officerLinks
    : citizenLinks;

  return (
    <div className="min-h-screen gradient-bg-subtle">
      {/* Mobile sidebar backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 glass z-50 transform transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-6 border-b border-secondary-200 dark:border-secondary-700">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-display font-bold gradient-text">DeepSlot</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-6 h-6 text-secondary-600 dark:text-secondary-400" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                  isActive
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                    : 'text-secondary-600 hover:bg-secondary-100 dark:text-secondary-400 dark:hover:bg-secondary-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-secondary-200 dark:border-secondary-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
              <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-secondary-900 dark:text-white truncate">
                {profile?.full_name || 'User'}
              </p>
              <p className="text-xs text-secondary-500 dark:text-secondary-400 capitalize">
                {profile?.role}
              </p>
            </div>
          </div>
            <div className="flex gap-2">
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'night' : 'light')}
              title={theme === 'light' ? 'Enable dark mode' : theme === 'dark' ? 'Enable night mode' : 'Back to light'}
              className="flex-1 btn-ghost flex items-center justify-center gap-2"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={signOut}
              className="flex-1 btn-ghost flex items-center justify-center gap-2 text-error-500"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="lg:ml-64 min-h-screen">
        {/* Top bar */}
        <header className="relative sticky top-0 z-30 glass border-b border-secondary-200 dark:border-secondary-700">
          <div className="flex items-center justify-between px-4 lg:px-8 py-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
            >
              <Menu className="w-6 h-6 text-secondary-600 dark:text-secondary-400" />
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-4">
              <LocationAccess />
              <Link
  to="/notifications"
  className="relative p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
  title={
    unreadCount > 0
      ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
      : 'Notifications'
  }
>
  <Bell className="w-6 h-6 text-secondary-600 dark:text-secondary-400" />

  {unreadCount > 0 && (
    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-error-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-secondary-900">
      {unreadCount > 99 ? '99+' : unreadCount}
    </span>
  )}
</Link>
              <button
                onClick={() => setProfileOpen((open) => !open)}
                className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center"
                title="Show profile details"
              >
                <User className="w-5 h-5 text-primary-600" />
              </button>
            </div>
          </div>
          {profileOpen && profile && (
            <div className="absolute right-4 top-full mt-2 w-72 rounded-2xl glass border border-secondary-200 dark:border-secondary-700 p-4 shadow-2xl z-50">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                  <User className="w-6 h-6 text-primary-600" />
                </div>
                <div>
                  <p className="font-semibold text-secondary-900 dark:text-white">
                    {profile.full_name || 'Profile'}
                  </p>
                  <p className="text-xs text-secondary-500 dark:text-secondary-400 capitalize">
                    {profile.role}
                  </p>
                </div>
              </div>
              <div className="space-y-3 text-sm text-secondary-600 dark:text-secondary-400">
                <div>
                  <p className="text-[11px] uppercase tracking-[.2em] text-secondary-400 dark:text-secondary-500">
                    Email
                  </p>
                  <p>{profile.email || 'Not set'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[.2em] text-secondary-400 dark:text-secondary-500">
                    Phone
                  </p>
                  <p>{profile.phone || 'Not set'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[.2em] text-secondary-400 dark:text-secondary-500">
                    Address
                  </p>
                  <p>{profile.address || 'Not set'}</p>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Page content */}
        <div className="p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
