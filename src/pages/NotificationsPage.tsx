import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Bell,
  Check,
  CheckCheck,
  CalendarCheck,
  Info,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  appointment_id?: string | null;
  action_status?: 'pending' | 'accepted' | 'rejected' | null;
  is_read: boolean;
  created_at: string;
}

const API_BASE =
  import.meta.env.VITE_API_URL ||
  'https://deepslot-clean.onrender.com';

export default function NotificationsPage() {
    const { profile } = useAuth();

    const [notifications, setNotifications] =
    useState<Notification[]>([]);

  const [loading, setLoading] =
    useState(true);

  async function fetchNotifications() {
    try {
      const token =
        localStorage.getItem('mern_token');

      if (!token) {
        throw new Error(
          'Session expired'
        );
      }

      const response = await fetch(
        `${API_BASE}/api/notifications`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            'Failed to load notifications'
        );
      }

      setNotifications(data);

    } catch (error: any) {
      console.error(error);

      toast.error(
        error?.message ||
          'Failed to load notifications'
      );
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(
    notificationId: string
  ) {
    try {
      const token =
        localStorage.getItem('mern_token');

      const response = await fetch(
        `${API_BASE}/api/notifications/${notificationId}/read`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          'Failed to mark notification as read'
        );
      }

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                is_read: true,
              }
            : notification
        )
      );

    } catch (error) {
      console.error(error);

      toast.error(
        'Failed to update notification'
      );
    }
  }

  async function markAllAsRead() {
    try {
      const token =
        localStorage.getItem('mern_token');

      const response = await fetch(
        `${API_BASE}/api/notifications/read-all`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          'Failed to mark notifications as read'
        );
      }

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );

      toast.success(
        'All notifications marked as read'
      );

    } catch (error) {
      console.error(error);

      toast.error(
        'Failed to update notifications'
      );
    }
  }

async function handleAppointmentAction(
  appointmentId: string,
  status: 'accepted' | 'rejected'
) {
  try {
    const token = localStorage.getItem('mern_token');

    const response = await fetch(
      `${API_BASE}/api/appointments/${appointmentId}/status`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      }
    );

    // First read as text so HTML errors don't cause JSON parsing error
    const responseText = await response.text();

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      console.error('Server returned non-JSON response:', responseText);

      throw new Error(
        `Server returned ${response.status} instead of JSON`
      );
    }

    if (!response.ok) {
      throw new Error(data.error || 'Failed to update appointment');
    }

    setNotifications((previous) =>
      previous.map((notification) =>
        String(notification.appointment_id) === String(appointmentId)
          ? {
              ...notification,
              action_status: status,
              is_read: true,
            }
          : notification
      )
    );

    toast.success(
      status === 'accepted'
        ? 'Appointment accepted'
        : 'Appointment rejected'
    );

  } catch (error: any) {
    console.error('APPOINTMENT ACTION ERROR:', error);

    toast.error(
      error?.message || 'Failed to update appointment'
    );
  }
}


  useEffect(() => {
    fetchNotifications();
  }, []);

  const unreadCount =
    notifications.filter(
      (notification) =>
        !notification.is_read
    ).length;

  function getIcon(type: string) {
    if (type === 'success') {
      return (
        <CalendarCheck className="w-5 h-5 text-green-600" />
      );
    }

    if (type === 'warning') {
      return (
        <AlertCircle className="w-5 h-5 text-yellow-600" />
      );
    }

    return (
      <Info className="w-5 h-5 text-blue-600" />
    );
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString(
      'en-IN',
      {
        dateStyle: 'medium',
        timeStyle: 'short',
      }
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">

        <div className="flex items-center gap-3">

          <div className="p-3 rounded-xl bg-primary-100">
            <Bell className="w-6 h-6 text-primary-600" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-secondary-900">
              Notifications
            </h1>

            <p className="text-sm text-secondary-500">
              Stay updated with your DeepSlot activities
            </p>
          </div>

        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-secondary-200 hover:bg-secondary-50 text-sm font-medium"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </button>
        )}

      </div>

      {/* Unread count */}
      {unreadCount > 0 && (
        <div className="mb-5 p-4 rounded-xl bg-primary-50 border border-primary-100">
          <p className="text-sm text-primary-700">
            You have{' '}
            <strong>
              {unreadCount}
            </strong>{' '}
            unread notification
            {unreadCount !== 1
              ? 's'
              : ''}
            .
          </p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card p-10 text-center">
          <div className="w-10 h-10 mx-auto border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />

          <p className="mt-4 text-secondary-500">
            Loading notifications...
          </p>
        </div>
      )}

      {/* Empty */}
      {!loading &&
        notifications.length === 0 && (
          <div className="card p-12 text-center">

            <Bell className="w-12 h-12 mx-auto text-secondary-300" />

            <h2 className="mt-4 text-lg font-semibold">
              No notifications
            </h2>

            <p className="mt-2 text-secondary-500">
              You're all caught up!
            </p>

          </div>
        )}

      {/* Notifications */}
      {!loading &&
        notifications.length > 0 && (
          <div className="space-y-3">

            {notifications.map(
              (notification) => (
                <div
                  key={notification.id}
                  onClick={() =>
                    !notification.is_read &&
                    markAsRead(
                      notification.id
                    )
                  }
                  className={`card p-5 cursor-pointer transition hover:shadow-md ${
                    !notification.is_read
                      ? 'border-l-4 border-primary-500 bg-primary-50/40'
                      : ''
                  }`}
                >

                  <div className="flex gap-4">

                    <div className="w-10 h-10 rounded-full bg-secondary-100 flex items-center justify-center flex-shrink-0">
                      {getIcon(
                        notification.type
                      )}
                    </div>

                    <div className="flex-1">

                      <div className="flex items-start justify-between gap-3">

                        <h3
                          className={`font-semibold ${
                            !notification.is_read
                              ? 'text-secondary-900'
                              : 'text-secondary-700'
                          }`}
                        >
                          {notification.title}
                        </h3>

                        {!notification.is_read && (
                          <span className="w-2.5 h-2.5 bg-primary-500 rounded-full mt-2 flex-shrink-0" />
                        )}

                      </div>

                      <p className="mt-1 text-sm text-secondary-600">
                        {notification.message}
                      </p>

                      {/* Officer appointment actions */}
{profile?.role === 'officer' &&
  notification.title === 'New Appointment' &&
  notification.appointment_id &&
  notification.action_status === 'pending' && (
    <div className="mt-4 flex gap-3">
      
      <button
        onClick={(event) => {
          event.stopPropagation();

          handleAppointmentAction(
            notification.appointment_id!,
            'accepted'
          );
        }}
        className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition"
      >
        <Check className="w-4 h-4" />
        Accept
      </button>

      <button
        onClick={(event) => {
          event.stopPropagation();

          handleAppointmentAction(
            notification.appointment_id!,
            'rejected'
          );
        }}
        className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition"
      >
        <AlertCircle className="w-4 h-4" />
        Reject
      </button>

    </div>
)}

{/* Appointment action result */}
{profile?.role === 'officer' &&
  notification.title === 'New Appointment' &&
  notification.action_status === 'accepted' && (
    <div className="mt-4 flex items-center gap-2 text-sm font-medium text-green-600">
      <Check className="w-4 h-4" />
      Appointment Accepted
    </div>
  )}

{profile?.role === 'officer' &&
  notification.title === 'New Appointment' &&
  notification.action_status === 'rejected' && (
    <div className="mt-4 flex items-center gap-2 text-sm font-medium text-red-600">
      <AlertCircle className="w-4 h-4" />
      Appointment Rejected
    </div>
  )}


                      <div className="mt-3 flex items-center justify-between">

                        <span className="text-xs text-secondary-400">
                          {formatDate(
                            notification.created_at
                          )}
                        </span>

                        {!notification.is_read && (
                          <button
                            onClick={(event) => {
                              event.stopPropagation();

                              markAsRead(
                                notification.id
                              );
                            }}
                            className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Mark as read
                          </button>
                        )}

                      </div>

                    </div>

                  </div>

                </div>
              )
            )}

          </div>
        )}

    </div>
  );
}