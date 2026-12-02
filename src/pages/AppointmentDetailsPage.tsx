import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import QRCode from 'qrcode';
import {
  Building2,
  Calendar,
  Clock,
  FileText,
  CheckCircle,
  AlertCircle,
  Download,
  Share2,
  ArrowLeft,
  QrCode,
  Printer,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import type { Appointment, Document, Payment, Service, Office } from '../types';
import { format } from 'date-fns';

export default function AppointmentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [appointment, setAppointment] = useState<(Appointment & { office: Office; service: Service }) | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (id) {
      fetchAppointmentDetails();
    }
  }, [id]);

  useEffect(() => {
    if (appointment?.qr_code) {
      generateQRCode(appointment.qr_code);
    }
  }, [appointment?.qr_code]);

  async function fetchAppointmentDetails() {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          office:offices(*),
          service:services(*)
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast.error('Appointment not found');
        navigate('/appointments');
        return;
      }

      setAppointment(data as Appointment & { office: Office; service: Service });

      // Fetch documents
      const { data: docs } = await supabase
        .from('documents')
        .select('*')
        .eq('appointment_id', id);

      if (docs) setDocuments(docs as Document[]);

      // Fetch payment
      const { data: paymentData } = await supabase
        .from('payments')
        .select('*')
        .eq('appointment_id', id)
        .maybeSingle();

      if (paymentData) setPayment(paymentData as Payment);
    } catch (error) {
      console.error('Error fetching appointment:', error);
      toast.error('Failed to load appointment');
    } finally {
      setLoading(false);
    }
  }

  async function generateQRCode(data: string) {
    try {
      const url = await QRCode.toDataURL(data, {
        width: 300,
        margin: 2,
        color: {
          dark: '#1e3a8a',
          light: '#ffffff',
        },
      });
      setQrDataUrl(url);
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  }

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (qrDataUrl) {
      const link = document.createElement('a');
      link.download = `QR-${appointment?.booking_id}.png`;
      link.href = qrDataUrl;
      link.click();
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Appointment ${appointment?.booking_id}`,
          text: `Property registration appointment on ${appointment && format(new Date(appointment.scheduled_date), 'MMM dd, yyyy')}`,
          url: window.location.href,
        });
      } catch (error) {
        console.log('Share cancelled');
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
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
    <div className="max-w-4xl mx-auto print:max-w-none">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8 print:hidden">
          <button
            onClick={() => navigate(-1)}
            className="btn-ghost flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <button onClick={handleShare} className="btn-ghost flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Share
            </button>
            <button onClick={handleDownload} className="btn-ghost flex items-center gap-2">
              <Download className="w-5 h-5" />
              Download
            </button>
            <button onClick={handlePrint} className="btn-secondary flex items-center gap-2">
              <Printer className="w-5 h-5" />
              Print
            </button>
          </div>
        </div>

        {/* Main Content Card */}
        <div className="card p-8 mb-6">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Left Side - Details */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-display font-bold text-secondary-900 dark:text-white">
                    Appointment Confirmation
                  </h1>
                  <p className="text-secondary-600 dark:text-secondary-400 mt-1">
                    Booking ID: {appointment?.booking_id}
                  </p>
                </div>
                <span className={getStatusBadge(appointment?.status || 'pending')}>
                  {appointment?.status.replace('_', ' ')}
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50">
                  <Building2 className="w-6 h-6 text-primary-500 mt-1" />
                  <div>
                    <p className="text-sm text-secondary-500">Office</p>
                    <p className="font-semibold text-secondary-900 dark:text-white">
                      {appointment?.office?.name}
                    </p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                      {appointment?.office?.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50">
                  <FileText className="w-6 h-6 text-accent-500 mt-1" />
                  <div>
                    <p className="text-sm text-secondary-500">Service</p>
                    <p className="font-semibold text-secondary-900 dark:text-white">
                      {appointment?.service?.name}
                    </p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      {appointment?.service?.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50">
                  <Calendar className="w-6 h-6 text-warning-500 mt-1" />
                  <div>
                    <p className="text-sm text-secondary-500">Date & Time</p>
                    <p className="font-semibold text-secondary-900 dark:text-white">
                      {appointment && format(new Date(appointment.scheduled_date), 'EEEE, MMMM dd, yyyy')}
                    </p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      <Clock className="w-4 h-4 inline mr-1" />
                      {appointment?.scheduled_time}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Details */}
              {payment && (
                <div className="p-4 rounded-xl border border-secondary-200 dark:border-secondary-700">
                  <h3 className="font-semibold text-secondary-900 dark:text-white mb-3">
                    Payment Details
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-secondary-500">Amount</span>
                      <span className="text-secondary-900 dark:text-white font-medium">
                        Rs. {payment.amount.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-500">Status</span>
                      <span className={`font-medium ${
                        payment.status === 'completed' ? 'text-success-600' : 'text-warning-600'
                      }`}>
                        {payment.status}
                      </span>
                    </div>
                    {payment.transaction_id && (
                      <div className="flex justify-between">
                        <span className="text-secondary-500">Transaction ID</span>
                        <span className="font-mono text-xs text-secondary-900 dark:text-white">
                          {payment.transaction_id}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Side - QR Code */}
            <div className="flex flex-col items-center justify-center">
              <div className="p-8 rounded-2xl bg-white border-2 border-secondary-100 shadow-lg">
                <div className="text-center mb-4">
                  <QrCode className="w-8 h-8 text-primary-500 mx-auto mb-2" />
                  <p className="text-sm text-secondary-500">Scan for verification</p>
                </div>
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code"
                    className="w-64 h-64 mx-auto"
                  />
                ) : (
                  <div className="w-64 h-64 flex items-center justify-center bg-secondary-100 rounded-lg">
                    <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                <p className="text-center text-xs text-secondary-500 mt-4 font-mono">
                  {appointment?.booking_id}
                </p>
              </div>

              <p className="text-sm text-secondary-500 text-center mt-4 max-w-xs">
                Present this QR code at the office for quick verification
              </p>
            </div>
          </div>
        </div>

        {/* Documents Section */}
        {documents.length > 0 && (
          <div className="card p-6 mb-6">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
              Uploaded Documents
            </h2>
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-primary-500" />
                    <div>
                      <p className="font-medium text-secondary-900 dark:text-white">
                        {doc.document_type}
                      </p>
                      <p className="text-xs text-secondary-500">{doc.file_name}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-medium ${
                    doc.verification_status === 'verified' ? 'text-success-600' :
                    doc.verification_status === 'rejected' ? 'text-error-600' :
                    'text-warning-600'
                  }`}>
                    {doc.verification_status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Office Contact Info */}
        <div className="card p-6 mb-6">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Office Contact
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary-50 dark:bg-secondary-800/50">
              <MapPin className="w-5 h-5 text-primary-500" />
              <div>
                <p className="text-xs text-secondary-500">Address</p>
                <p className="text-sm text-secondary-900 dark:text-white">
                  {appointment?.office?.address}
                </p>
              </div>
            </div>
            {appointment?.office?.phone && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary-50 dark:bg-secondary-800/50">
                <Phone className="w-5 h-5 text-primary-500" />
                <div>
                  <p className="text-xs text-secondary-500">Phone</p>
                  <p className="text-sm text-secondary-900 dark:text-white">
                    {appointment.office.phone}
                  </p>
                </div>
              </div>
            )}
            {appointment?.office?.email && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary-50 dark:bg-secondary-800/50">
                <Mail className="w-5 h-5 text-primary-500" />
                <div>
                  <p className="text-xs text-secondary-500">Email</p>
                  <p className="text-sm text-secondary-900 dark:text-white">
                    {appointment.office.email}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Important Information */}
        <div className="card p-6 print:hidden">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Important Information
          </h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-warning-50 dark:bg-warning-900/20">
              <AlertCircle className="w-5 h-5 text-warning-500 mt-0.5" />
              <div className="text-sm text-warning-700 dark:text-warning-400">
                <p className="font-medium">Arrive Early</p>
                <p>Please arrive at the office at least 15 minutes before your scheduled time.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-xl bg-primary-50 dark:bg-primary-900/20">
              <CheckCircle className="w-5 h-5 text-primary-500 mt-0.5" />
              <div className="text-sm text-primary-700 dark:text-primary-400">
                <p className="font-medium">Carry Original Documents</p>
                <p>Bring all original documents for verification along with photocopies.</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Print-only Footer */}
      {/* Print-only Footer */}
<div className="hidden print:block mt-8 text-center text-sm text-secondary-500">
  <p>Generated from DeepSlot - Smart Property Registration Portal</p>
  <p>Government of Andhra Pradesh</p>
  <p>Developed by Sadamsetty Hemchand</p>
  <p>{format(new Date(), 'MMM dd, yyyy HH:mm')}</p>
</div>
    </div>
  );
}
