import { useEffect, useState } from 'react';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  'https://deepslot-clean.onrender.com';

interface Appointment {
  id: string;
  booking_id: string;
  user_id: string;
  office_id: string;
  service_id: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
}

interface DocumentRecord {
  id: string;
  appointment_id: string;

  aadhaar?: {
    filename: string;
    originalName: string;
  };

  photo?: {
    filename: string;
    originalName: string;
  };

  property?: {
    filename: string;
    originalName: string;
  };

  saleDeed?: {
    filename: string;
    originalName: string;
  };

  status?: string;
  correction_requested?: boolean;
  correction_message?: string | null;
}

const VerifyDocuments = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);

  const [documents, setDocuments] =
    useState<DocumentRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [documentsLoading, setDocumentsLoading] =
    useState(false);

  const [actionLoading, setActionLoading] =
  useState(false);

const [correctionMessage, setCorrectionMessage] =
  useState('');  

  const [error, setError] = useState('');

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const token = localStorage.getItem('mern_token');

      if (!token) {
        setError('Officer login session expired.');
        return;
      }

      const response = await fetch(
        `${API_BASE}/api/appointments`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Failed to load appointments'
        );
      }

      setAppointments(data);

    } catch (err: any) {
      console.error(err);
      setError(
        err.message || 'Failed to load appointments'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleViewDocuments = async (
    appointment: Appointment
  ) => {
    try {
      setDocumentsLoading(true);
      setError('');

      const token =
        localStorage.getItem('mern_token');

      const response = await fetch(
        `${API_BASE}/api/documents/${appointment.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Failed to load documents'
        );
      }

      setDocuments(data);
      setSelectedAppointment(appointment);

    } catch (err: any) {
      console.error(
        'VIEW DOCUMENTS ERROR:',
        err
      );

      setError(
        err.message || 'Failed to load documents'
      );
    } finally {
      setDocumentsLoading(false);
    }
  };

  const handleConfirmAppointment = async () => {
  if (!selectedAppointment) return;

  try {
    setActionLoading(true);
    setError('');

    const token =
      localStorage.getItem('mern_token');

    const response = await fetch(
      `${API_BASE}/api/documents/${selectedAppointment.id}/verify`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'confirm',
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
          'Failed to confirm appointment'
      );
    }

    alert(
      'Documents verified and appointment confirmed successfully.'
    );

    closeDocuments();

    await loadAppointments();

  } catch (err: any) {
    console.error(
      'CONFIRM APPOINTMENT ERROR:',
      err
    );

    setError(
      err.message ||
        'Failed to confirm appointment'
    );
  } finally {
    setActionLoading(false);
  }
};

const handleRequestCorrection = async () => {
  if (!selectedAppointment) return;

  const message =
    correctionMessage.trim();

  if (!message) {
    alert(
      'Please enter what needs to be corrected.'
    );
    return;
  }

  try {
    setActionLoading(true);
    setError('');

    const token =
      localStorage.getItem('mern_token');

    const response = await fetch(
      `${API_BASE}/api/documents/${selectedAppointment.id}/verify`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'correction',
          correction_message: message,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
          'Failed to request correction'
      );
    }

    alert(
      'Correction request sent to the citizen.'
    );

    setCorrectionMessage('');

    closeDocuments();

    await loadAppointments();

  } catch (err: any) {
    console.error(
      'REQUEST CORRECTION ERROR:',
      err
    );

    setError(
      err.message ||
        'Failed to request correction'
    );
  } finally {
    setActionLoading(false);
  }
};

  const closeDocuments = () => {
    setSelectedAppointment(null);
    setDocuments(null);
  };

  if (loading) {
    return (
      <div className="card p-12 text-center">
        <div className="w-10 h-10 mx-auto border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />

        <p className="mt-4 text-secondary-500">
          Loading appointments...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-secondary-900">
          Document Verification
        </h1>

        <p className="text-secondary-500 mt-1">
          Review documents submitted by citizens
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 text-red-600">
          {error}
        </div>
      )}

      {appointments.length === 0 ? (
        <div className="card p-12 text-center">
          <h2 className="text-xl font-semibold mb-2">
            No Appointments
          </h2>

          <p className="text-secondary-500">
            No appointments are available for your office.
          </p>
        </div>
      ) : (
        <div className="space-y-4">

          {appointments.map((appointment) => (
            <div
              key={appointment.id}
              className="card p-6"
            >

              <div className="flex justify-between items-start">

                <div>
                  <h2 className="text-lg font-semibold">
                    Booking ID: {appointment.booking_id}
                  </h2>

                  <p className="text-secondary-500 mt-2">
                    Date: {appointment.scheduled_date}
                  </p>

                  <p className="text-secondary-500">
                    Time: {appointment.scheduled_time}
                  </p>

                  <p className="text-secondary-500">
                    Appointment Status:{' '}
                    {appointment.status}
                  </p>
                </div>

                <span className="px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-700">
                  Pending Verification
                </span>

              </div>

              <div className="mt-5 pt-5 border-t border-secondary-200">

                <button
                  className="px-5 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50"
                  disabled={documentsLoading}
                  onClick={() =>
                    handleViewDocuments(appointment)
                  }
                >
                  {documentsLoading
                    ? 'Loading...'
                    : 'View Documents'}
                </button>

              </div>

            </div>
          ))}

        </div>
      )}

      {/* DOCUMENT MODAL */}
      {selectedAppointment && documents && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

            <div className="p-6 border-b flex justify-between items-center">

              <div>
                <h2 className="text-xl font-bold">
                  Document Verification
                </h2>

                <p className="text-secondary-500 mt-1">
                  Booking ID:{' '}
                  {selectedAppointment.booking_id}
                </p>
              </div>

              <button
                onClick={closeDocuments}
                className="text-2xl text-secondary-500 hover:text-red-500"
              >
                ×
              </button>

            </div>

            <div className="p-6 space-y-4">

              <DocumentRow
                title="Aadhaar Card"
                file={documents.aadhaar}
              />

              <DocumentRow
                title="Photo"
                file={documents.photo}
              />

              <DocumentRow
                title="Property Document"
                file={documents.property}
              />

              <DocumentRow
  title="Sale Deed"
  file={documents.saleDeed}
/>

<div className="mt-6">
  <label className="block text-sm font-semibold mb-2">
    Correction Message
  </label>

  <textarea
    value={correctionMessage}
    onChange={(e) =>
      setCorrectionMessage(e.target.value)
    }
    placeholder="Example: Please upload a clearer Aadhaar document."
    rows={3}
    className="w-full border border-secondary-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary-500"
  />
</div>

</div>

<div className="p-6 border-t flex justify-end gap-3">

              <button
                onClick={closeDocuments}
                className="px-5 py-2 rounded-lg border border-secondary-300"
              >
                Close
              </button>

              <button
  onClick={handleConfirmAppointment}
  disabled={actionLoading}
  className="px-5 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
>
  {actionLoading
    ? 'Processing...'
    : 'Confirm Appointment'}
</button>

<button
  onClick={handleRequestCorrection}
  disabled={actionLoading}
  className="px-5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
>
  {actionLoading
    ? 'Processing...'
    : 'Request Correction'}
</button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
};

const DocumentRow = ({
  title,
  file,
}: {
  title: string;
  file?: {
    filename: string;
    originalName: string;
  };
}) => {

  if (!file) {
    return (
      <div className="p-4 rounded-lg bg-red-50 text-red-600">
        {title}: Document not found
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between p-4 border rounded-xl">

      <div>
        <p className="font-semibold">
          {title}
        </p>

        <p className="text-sm text-secondary-500">
          {file.originalName}
        </p>
      </div>

      <span className="px-3 py-1 rounded-lg bg-green-100 text-green-700 text-sm">
        Uploaded
      </span>

    </div>
  );
};

export default VerifyDocuments;