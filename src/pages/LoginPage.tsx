import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }

    if (!password) {
      toast.error('Please enter your password');
      return;
    }

    setLoading(true);

    try {
      const result = await signIn(
        email.trim(),
        password
      );

      if (!result) {
        toast.error('Login failed. Please try again.');
        return;
      }

      const { error, profile } = result;

      if (error) {
        toast.error(
          error.message || 'Invalid email or password'
        );
        return;
      }

      if (!profile) {
        toast.error('Unable to load your account profile');
        return;
      }

      // Normal login is ONLY for citizens
      if (profile.role !== 'citizen') {
        toast.error(
          'Officer and Admin accounts must use Staff Login.'
        );
        return;
      }

      toast.success('Welcome back!');

      navigate('/dashboard');
    } catch (error: any) {
      console.error('Citizen login error:', error);

      toast.error(
        error?.message ||
          'Unable to login. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-bg-subtle flex items-center justify-center p-4">
      <div className="absolute inset-0 pattern-dots opacity-10" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative"
      >
        <div className="card p-8">

          {/* Logo */}
          <div className="text-center mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-3 mb-6"
            >
              <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center">
                <Building2 className="w-7 h-7 text-white" />
              </div>

              <span className="text-2xl font-display font-bold gradient-text">
                DeepSlot
              </span>
            </Link>

            <h1 className="text-2xl font-display font-bold text-secondary-900 dark:text-white">
              Citizen Login
            </h1>

            <p className="text-secondary-600 dark:text-secondary-400 mt-2">
              Sign in to manage your property registration appointments
            </p>
          </div>

          {/* Citizen Account Information */}
          <div className="mb-6 p-4 rounded-xl border-2 border-primary-500 bg-primary-50 dark:bg-primary-900/30">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary-600" />

              <span className="font-semibold text-secondary-900 dark:text-white">
                Citizen Account
              </span>
            </div>

            <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-1">
              Citizens can book appointments and view registration status.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                Email Address
              </label>

              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  className="input-field pl-12"
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />

                <input
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  className="input-field pl-12 pr-12"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2"
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5 text-secondary-400" />
                  ) : (
                    <Eye className="w-5 h-5 text-secondary-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember / Forgot */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                />

                <span className="text-secondary-600 dark:text-secondary-400">
                  Remember me
                </span>
              </label>

              <button
                type="button"
                onClick={() =>
                  toast('Password reset can be added here.')
                }
                className="text-primary-600 hover:text-primary-700 dark:text-primary-400"
              >
                Forgot password?
              </button>
            </div>

            {/* Login */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Citizen Sign In
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Register */}
          <div className="mt-8 text-center">
            <p className="text-secondary-600 dark:text-secondary-400">
              Don't have a citizen account?{' '}

              <Link
                to="/register"
                className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-medium"
              >
                Create Citizen Account
              </Link>
            </p>
          </div>

          {/* Staff Login */}
          <div className="mt-6 pt-6 border-t border-secondary-200 dark:border-secondary-700 text-center">
            <p className="text-sm text-secondary-600 dark:text-secondary-400">
              Are you an Officer or Admin?
            </p>

            <Link
              to="/staff-login"
              className="inline-block mt-2 text-primary-600 hover:text-primary-700 dark:text-primary-400 font-medium"
            >
              Staff Login
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-secondary-500 dark:text-secondary-400">
            Government of Andhra Pradesh - Property Registration Portal
          </p>
        </div>
      </motion.div>
    </div>
  );
}