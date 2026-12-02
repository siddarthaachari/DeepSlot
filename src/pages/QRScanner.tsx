import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import axios from "axios";
import { CheckCircle, AlertCircle, QrCode } from "lucide-react";

export default function QRScanner() {
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const [scanned, setScanned] = useState("");
  const [appointment, setAppointment] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          console.log("QR SCANNED:", decodedText);

          setScanned(decodedText);

          try {
            await scanner.stop();
          } catch (err) {
            console.log("Scanner stop:", err);
          }

          fetchAppointment(decodedText);
        },
        () => {}
      )
      .catch((err) => {
        console.error("Scanner error:", err);
        setError("Unable to access camera.");
      });

    return () => {
      if (scannerRef.current) {
        scannerRef.current
          .stop()
          .catch(() => {});
      }
    };
  }, []);

  async function fetchAppointment(bookingId: string) {
    try {
      setError("");

      const token = localStorage.getItem("mern_token");

      const response = await axios.get(
        `https://deepslot-clean.onrender.com/api/appointments`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const appointments = response.data;

      const found = appointments.find(
        (appointment: any) =>
          appointment.booking_id === bookingId
      );

      if (!found) {
        setError("Appointment not found.");
        return;
      }

      setAppointment(found);

    } catch (err) {
      console.error(err);
      setError("Failed to fetch appointment.");
    }
  }

  return (
    <div className="max-w-3xl mx-auto">

      <div className="card p-8">

        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full gradient-bg flex items-center justify-center mx-auto mb-4">
            <QrCode className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-2xl font-bold">
            Scan Appointment QR
          </h1>

          <p className="text-secondary-500 mt-2">
            Ask the citizen to show their appointment QR code.
          </p>
        </div>

        {!appointment && !error && (
          <div
            id="qr-reader"
            className="w-full"
          />
        )}

        {scanned && (
          <div className="mt-6 p-4 rounded-xl bg-secondary-50">
            <p className="text-sm text-secondary-500">
              Scanned Booking ID
            </p>

            <p className="font-mono font-bold text-lg">
              {scanned}
            </p>
          </div>
        )}

        {error && (
          <div className="mt-6 p-4 rounded-xl bg-error-50 text-error-600 flex gap-3">
            <AlertCircle />
            <span>{error}</span>
          </div>
        )}

        {appointment && (
          <div className="mt-6">

            <div className="p-6 rounded-xl bg-success-50 border border-success-200">

              <div className="flex items-center gap-3 mb-5">
                <CheckCircle className="text-success-600" />

                <h2 className="text-xl font-semibold">
                  Appointment Found
                </h2>
              </div>

              <div className="space-y-3">

                <p>
                  <strong>Citizen:</strong>{" "}
                  {appointment.profile?.full_name}
                </p>

                <p>
                  <strong>Booking ID:</strong>{" "}
                  {appointment.booking_id}
                </p>

                <p>
                  <strong>Service:</strong>{" "}
                  {appointment.service?.name}
                </p>

                <p>
                  <strong>Date:</strong>{" "}
                  {appointment.scheduled_date}
                </p>

                <p>
                  <strong>Time:</strong>{" "}
                  {appointment.scheduled_time}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  {appointment.status}
                </p>

              </div>

            </div>

          </div>
        )}

      </div>

    </div>
  );
}