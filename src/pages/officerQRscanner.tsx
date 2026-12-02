import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { CheckCircle, QrCode, AlertCircle } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

interface Appointment {
  id: string;
  booking_id: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  office?: {
    name: string;
  };
  service?: {
    name: string;
    fee: number;
  };
  profile?: {
    full_name: string;
    email: string;
    phone?: string;
  };
}

export default function OfficerQRScanner() {
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const [scanning, setScanning] = useState(false);
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [error, setError] = useState("");

  const API_BASE =
    import.meta.env.VITE_API_URL ||
    "https://deepslot-clean.onrender.com";

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    try {
      setError("");
      setAppointment(null);

      const scanner = new Html5Qrcode("qr-reader");

      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: {
            width: 250,
            height: 250,
          },
        },
        async (decodedText) => {
          console.log("QR SCANNED:", decodedText);

          await stopScanner();

          await findAppointment(decodedText);
        },
        () => {
          // Ignore normal scanning failures
        }
      );

      setScanning(true);
    } catch (err) {
      console.error("Scanner error:", err);
      setError("Unable to access camera. Please allow camera permission.");
      toast.error("Unable to start camera");
    }
  };

  const stopScanner = async () => {
    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState();

        if (state === 2) {
          await scannerRef.current.stop();
        }

        scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch (err) {
      console.error("Stop scanner error:", err);
    }

    setScanning(false);
  };

  const findAppointment = async (bookingId: string) => {
    try {
      setError("");

      const token = localStorage.getItem("mern_token");

      const response = await axios.get(
        `${API_BASE}/api/appointments/qr/${bookingId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("APPOINTMENT:", response.data);

      setAppointment(response.data);

      toast.success("Appointment found!");
    } catch (err: any) {
      console.error(
        "Appointment lookup error:",
        err.response?.data || err.message
      );

      setAppointment(null);

      setError(
        err.response?.data?.error ||
          "Appointment not found"
      );

      toast.error("Invalid QR code");
    }
  };

  const handleCheckIn = async () => {
    if (!appointment) return;

    try {
      const token = localStorage.getItem("mern_token");

      await axios.patch(
        `${API_BASE}/api/appointments/${appointment.id}/check-in`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success("Citizen checked in successfully!");

      setAppointment({
        ...appointment,
        status: "checked_in",
      });
    } catch (err: any) {
      console.error(
        "Check-in error:",
        err.response?.data || err.message
      );

      toast.error(
        err.response?.data?.error ||
          "Unable to check in appointment"
      );
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="card p-8">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full gradient-bg flex items-center justify-center mx-auto mb-4">
            <QrCode className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-2xl font-display font-bold text-secondary-900 dark:text-white">
            QR Code Scanner
          </h1>

          <p className="text-secondary-600 dark:text-secondary-400 mt-2">
            Scan the citizen's appointment QR code
          </p>
        </div>

        {/* Scanner */}
        <div className="mb-6">
          <div
            id="qr-reader"
            className="w-full max-w-md mx-auto overflow-hidden rounded-xl"
          />
        </div>

        {/* Start / Stop */}
        <div className="flex justify-center mb-8">
          {!scanning ? (
            <button
              onClick={startScanner}
              className="btn-primary flex items-center gap-2"
            >
              <QrCode className="w-5 h-5" />
              Start Scanner
            </button>
          ) : (
            <button
              onClick={stopScanner}
              className="btn-secondary"
            >
              Stop Scanner
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-error-50 dark:bg-error-900/20 mb-6">
            <AlertCircle className="w-5 h-5 text-error-500 mt-0.5" />

            <div>
              <p className="font-medium text-error-700 dark:text-error-400">
                Scan Failed
              </p>

              <p className="text-sm text-error-600 dark:text-error-400">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* Appointment */}
        {appointment && (
          <div className="border border-secondary-200 dark:border-secondary-700 rounded-xl p-6">

            <div className="flex items-center gap-3 mb-6">
              <CheckCircle className="w-7 h-7 text-success-500" />

              <div>
                <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                  Appointment Found
                </h2>

                <p className="text-sm text-secondary-500">
                  QR verification successful
                </p>
              </div>
            </div>

            <div className="space-y-4">

              <div>
                <p className="text-sm text-secondary-500">
                  Citizen
                </p>

                <p className="font-medium text-secondary-900 dark:text-white">
                  {appointment.profile?.full_name || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-sm text-secondary-500">
                  Booking ID
                </p>

                <p className="font-mono font-semibold text-primary-600">
                  {appointment.booking_id}
                </p>
              </div>

              <div>
                <p className="text-sm text-secondary-500">
                  Service
                </p>

                <p className="font-medium text-secondary-900 dark:text-white">
                  {appointment.service?.name || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-sm text-secondary-500">
                  Office
                </p>

                <p className="font-medium text-secondary-900 dark:text-white">
                  {appointment.office?.name || "N/A"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">

                <div>
                  <p className="text-sm text-secondary-500">
                    Date
                  </p>

                  <p className="font-medium text-secondary-900 dark:text-white">
                    {appointment.scheduled_date}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-secondary-500">
                    Time
                  </p>

                  <p className="font-medium text-secondary-900 dark:text-white">
                    {appointment.scheduled_time}
                  </p>
                </div>

              </div>

              <div>
                <p className="text-sm text-secondary-500">
                  Status
                </p>

                <span className="badge-primary">
                  {appointment.status}
                </span>
              </div>

            </div>

            {/* Check In */}
            {appointment.status === "confirmed" && (
              <button
                onClick={handleCheckIn}
                className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-5 h-5" />
                Check In Citizen
              </button>
            )}

            {appointment.status === "checked_in" && (
              <div className="mt-6 p-4 rounded-xl bg-success-50 dark:bg-success-900/20 text-center">
                <CheckCircle className="w-6 h-6 text-success-500 mx-auto mb-2" />

                <p className="font-semibold text-success-700 dark:text-success-400">
                  Citizen Already Checked In
                </p>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}