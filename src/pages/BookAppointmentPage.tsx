import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  CreditCard,
  CheckCircle,
  Calendar,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import type { Office, Service, Slot } from '../types';
import { supabase } from '../lib/supabase';
import { fetchOffices, fetchServices, fetchSlots as loadSlots, createAppointment, isMernApi } from '../lib/api';
import { services as serviceSeed } from '../lib/services';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths, isSunday, getDay, isBefore, startOfDay } from 'date-fns';

const steps = [
  { id: 1, title: 'Select Office', icon: Building2 },
  { id: 2, title: 'Choose Service', icon: FileText },
  { id: 3, title: 'Pick Date & Time', icon: Calendar },
  { id: 4, title: 'Review & Confirm', icon: CheckCircle },
];

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [offices, setOffices] = useState<Office[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);

  const [selectedOffice, setSelectedOffice] = useState<Office | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  async function fetchInitialData() {
    try {
      const [officeData, serviceData] = await Promise.all([
        fetchOffices(),
        fetchServices(),
      ]);

      setOffices(officeData);
      setServices(serviceData.length ? serviceData : serviceSeed);
    } catch (error) {
      console.error('Error fetching data:', error);
      setOffices([]);
      setServices(serviceSeed);
      toast.error('Failed to load booking data. Using fallback services.');
    }
  }

  useEffect(() => {
    if (selectedOffice && selectedService) {
      fetchSlots();
    }
  }, [selectedOffice, selectedService, currentMonth]);

  async function fetchSlots() {
  if (!selectedOffice || !selectedService) return;

  const startDate = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
  const endDate = format(endOfMonth(currentMonth), 'yyyy-MM-dd');

  try {
    const slotData = await loadSlots({
      officeId: selectedOffice.id,
      serviceId: selectedService.id,
      startDate,
      endDate,
    });

    console.log("Slots received:", slotData);

    setSlots(slotData);
  } catch (error) {
    console.error("Error fetching slots:", error);
    setSlots([]);
  }
}

  const getSlotsForDate = (date: Date): Slot[] => {
    return slots.filter((slot) => isSameDay(new Date(slot.date), date));
  };

  const handleConfirmBooking = async () => {
  if (!selectedOffice || !selectedService || !selectedSlot || !profile) {
    toast.error("Please complete all selections");
    return;
  }

  setLoading(true);

  try {
    const year = new Date().getFullYear();

    const bookingId = isMernApi
      ? `DS-${year}-${Date.now()}`
      : `DS-${year}-${selectedOffice.id}-${selectedSlot.id}`;

    const qrData = `${bookingId}-${Date.now()}-${profile.id.substring(0, 8)}`;

    // ================================
    // MERN API FLOW
    // ================================
    if (isMernApi) {
      console.log("MERN API FLOW STARTED");

      const result = await createAppointment({
        booking_id: bookingId,
        user_id: profile.id,
        office_id: selectedOffice.id,
        service_id: selectedService.id,
        slot_id: selectedSlot.id,
        status: "payment_pending",
        scheduled_date: selectedSlot.date,
        scheduled_time: selectedSlot.start_time,
        qr_code: qrData,
        notes,
      });

      console.log("CREATE APPOINTMENT RESULT:", result);

      const appointmentId =
        result?.id ||
        result?._id ||
        result?.appointmentId ||
        result?.appointment?.id ||
        result?.appointment?._id ||
        result?.data?.id ||
        result?.data?._id;

      console.log("APPOINTMENT ID:", appointmentId);

      if (!appointmentId) {
        throw new Error(
          "Appointment created, but appointment ID was not returned."
        );
      }

      console.log(
        "NAVIGATING TO PAYMENT:",
        `/payment/${appointmentId}`
      );

      toast.success("Booking created. Proceeding to payment...");

      window.location.href = `/documents/${appointmentId}`;

      return;
    }

    // ================================
    // SUPABASE FLOW
    // ================================
    console.log("SUPABASE FLOW STARTED");

    const { data: appointment, error: appointmentError } =
      await supabase
        .from("appointments")
        .insert({
          booking_id: bookingId,
          user_id: profile.id,
          office_id: selectedOffice.id,
          service_id: selectedService.id,
          slot_id: selectedSlot.id,
          status: "payment_pending",
          scheduled_date: selectedSlot.date,
          scheduled_time: selectedSlot.start_time,
          qr_code: qrData,
          notes,
        })
        .select()
        .single();

    if (appointmentError) {
      throw appointmentError;
    }

    console.log("SUPABASE APPOINTMENT CREATED:", appointment);

    await supabase
      .from("slots")
      .update({
        booked_count: selectedSlot.booked_count + 1,
      })
      .eq("id", selectedSlot.id);

    const { error: paymentError } = await supabase
      .from("payments")
      .insert({
        appointment_id: appointment.id,
        user_id: profile.id,
        amount: selectedService.fee,
        currency: "INR",
        payment_method: "online",
        status: "pending",
      });

    if (paymentError) {
      throw paymentError;
    }

    console.log(
      "NAVIGATING TO PAYMENT:",
      `/payment/${appointment.id}`
    );

    toast.success("Booking created. Proceeding to payment...");

    window.location.href = `/payment/${appointment.id}`;

  } catch (error: any) {
    console.error("ERROR BOOKING APPOINTMENT:", error);

    toast.error(
      error?.message || "Failed to book appointment"
    );
  } finally {
    setLoading(false);
  }
};


  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-4">
              Select Sub-Registrar Office
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {offices.map((office) => (
                <motion.div
                  key={office.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setSelectedOffice(office);
                    setCurrentStep(2);
                  }}
                  className={`card-hover p-5 cursor-pointer ${
                    selectedOffice?.id === office.id ? 'ring-2 ring-primary-500' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-secondary-900 dark:text-white">
                        {office.name}
                      </h3>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400 line-clamp-2">
                        {office.address}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-secondary-500">
                        <span>{office.district}</span>
                        <span>{office.pincode}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={() => setCurrentStep(1)}
                className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                Select Service Type
              </h2>
            </div>

            {selectedOffice && (
              <div className="p-4 rounded-xl bg-primary-50 dark:bg-primary-900/30 mb-6">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-primary-600" />
                  <span className="font-medium text-primary-700 dark:text-primary-400">
                    {selectedOffice.name}
                  </span>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              {services.map((service) => (
                <motion.div
                  key={service.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setSelectedService(service);
                    setCurrentStep(3);
                  }}
                  className={`card-hover p-5 cursor-pointer ${
                    selectedService?.id === service.id ? 'ring-2 ring-primary-500' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-secondary-900 dark:text-white">
                        {service.name}
                      </h3>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                        {service.description}
                      </p>
                      <div className="flex items-center gap-4 mt-3 text-sm">
                        <span className="text-primary-600 dark:text-primary-400 font-semibold">
                          Rs. {service.fee.toLocaleString()}
                        </span>
                        <span className="text-secondary-500">
                          {service.processing_time} days processing
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 3:
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(currentMonth);
        const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
        const startDay = getDay(monthStart);
        const blankDays = Array.from({ length: startDay }, () => null as null);
        const visibleDays = [...blankDays, ...days];
        const trailingEmpty = (7 - (visibleDays.length % 7)) % 7;
        const calendarDays = [
          ...visibleDays,
          ...Array.from({ length: trailingEmpty }, () => null as null),
        ];
        const slotsForSelectedDate = selectedSlot
          ? getSlotsForDate(new Date(selectedSlot.date)).filter(
             (s) => s.booked_count < s.capacity
            )
          : [];

        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={() => setCurrentStep(2)}
                className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                Select Date & Time
              </h2>
            </div>

            {selectedOffice && selectedService && (
              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-xl bg-primary-50 dark:bg-primary-900/30">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-primary-600" />
                    <span className="text-sm font-medium text-primary-700 dark:text-primary-400">
                      {selectedOffice.name}
                    </span>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-accent-600" />
                    <span className="text-sm font-medium text-accent-700 dark:text-accent-400">
                      {selectedService.name} - Rs. {selectedService.fee.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Calendar */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <button
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
                  {format(currentMonth, 'MMMM yyyy')}
                </h3>
                <button
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-2 mb-4">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div
                    key={day}
                    className="text-center text-sm font-medium text-secondary-500 py-2"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {calendarDays.map((day, index) => {
                  if (!day) {
                    return <div key={`empty-${index}`} className="aspect-square rounded-xl bg-transparent" />;
                  }

                  const daySlots = getSlotsForDate(day).filter(
                    (s) => s.booked_count < s.capacity
                  );
                  const dayCount = daySlots.reduce(
                    (sum, slot) => sum + Math.max(slot.capacity - slot.booked_count, 0),
                    0
                  );
                  const availableCount = dayCount || 500;
                  const isSundayDay = isSunday(day);
                  const isPast = isBefore(day, startOfDay(new Date()));
                  const isDisabled = isSundayDay || isPast || daySlots.length === 0;

                  return (
                    <button
                      key={day.toISOString()}
                      disabled={isDisabled}
                      onClick={() => {
                        const availableSlots = daySlots.filter(
                          (s) => s.booked_count < s.capacity
                        );
                        if (availableSlots.length > 0) {
                          setSelectedSlot(availableSlots[0]);
                          setCurrentStep(4);
                        }
                      }}
                      className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-medium transition-all ${
                        isDisabled
                          ? 'text-secondary-300 dark:text-secondary-600 cursor-not-allowed bg-secondary-100/50 dark:bg-secondary-900/30'
                          : isToday(day)
                          ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400 hover:bg-primary-200'
                          : 'hover:bg-secondary-100 dark:hover:bg-secondary-800 text-secondary-700 dark:text-secondary-300'
                      } ${selectedSlot && isSameDay(day, new Date(selectedSlot.date))
                        ? 'bg-primary-500 text-white hover:bg-primary-600'
                        : ''
                      }`}
                    >
                      <span className="text-lg font-semibold">{format(day, 'd')}</span>
                      {isSundayDay ? (
                        <span className="text-[10px] uppercase tracking-[0.2em] text-warning-500 mt-1">
                          Holiday
                        </span>
                      ) : (
                        <span className="text-[11px] text-secondary-500 mt-1">
                          {availableCount.toLocaleString()} slots
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Available Times */}
              <div className="mt-8">
                <h4 className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-4">
                  Available Time Slots
                </h4>
                {slotsForSelectedDate.length === 0 ? (
                <div className="rounded-xl border border-dashed border-secondary-300 p-6 text-center text-secondary-500 dark:border-secondary-700 dark:text-secondary-400">
                  {selectedSlot
                    ? 'No available time slots for the selected date.'
                    : 'Select a date to view available time slots.'}
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {slotsForSelectedDate.map((slot) => (
                    <motion.button
                      key={slot.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setSelectedSlot(slot);
                        setCurrentStep(4);
                      }}
                      className={`p-3 rounded-xl text-sm font-medium transition-all ${
                        selectedSlot?.id === slot.id
                          ? 'gradient-bg text-white'
                          : 'bg-secondary-100 dark:bg-secondary-800 text-secondary-700 dark:text-secondary-300 hover:bg-primary-100 dark:hover:bg-primary-900/30'
                      }`}
                    >
                      <div className="flex items-center gap-1 justify-center">
                        <Clock className="w-3 h-3" />
                        <span>{slot.start_time}</span>
                      </div>
                      <p className="text-xs mt-1 opacity-75">
                        {Math.max(slot.capacity - slot.booked_count, 0)} left
                      </p>
                    </motion.button>
                  ))}
                </div>
              )}
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={() => setCurrentStep(3)}
                className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                Review & Confirm
              </h2>
            </div>

            <div className="card p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50">
                  <Building2 className="w-6 h-6 text-primary-500 mt-1" />
                  <div>
                    <p className="text-sm text-secondary-500">Office</p>
                    <p className="font-medium text-secondary-900 dark:text-white">
                      {selectedOffice?.name}
                    </p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      {selectedOffice?.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50">
                  <FileText className="w-6 h-6 text-accent-500 mt-1" />
                  <div>
                    <p className="text-sm text-secondary-500">Service</p>
                    <p className="font-medium text-secondary-900 dark:text-white">
                      {selectedService?.name}
                    </p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      {selectedService?.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-secondary-50 dark:bg-secondary-800/50">
                  <Calendar className="w-6 h-6 text-warning-500 mt-1" />
                  <div>
                    <p className="text-sm text-secondary-500">Date & Time</p>
                    <p className="font-medium text-secondary-900 dark:text-white">
                      {selectedSlot && format(new Date(selectedSlot.date), 'EEEE, MMMM dd, yyyy')}
                    </p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      {selectedSlot?.start_time} - {selectedSlot?.end_time}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any special requirements or notes..."
                  rows={3}
                  className="input-field resize-none"
                />
              </div>

              <div className="p-4 rounded-xl bg-primary-50 dark:bg-primary-900/30">
                <div className="flex items-center justify-between">
                  <span className="text-secondary-600 dark:text-secondary-400">Service Fee</span>
                  <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                    Rs. {selectedService?.fee.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-warning-50 dark:bg-warning-900/20">
                <AlertCircle className="w-5 h-5 text-warning-500 mt-0.5" />
                <div className="text-sm text-warning-700 dark:text-warning-400">
                  <p className="font-medium">Important</p>
                  <p>
                    Please arrive at the office 15 minutes before your scheduled time.
                    Carry original documents for verification.
                  </p>
                </div>
              </div>

              <button
                onClick={handleConfirmBooking}
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <CreditCard className="w-5 h-5" />
                    Proceed to Payment
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Progress Steps */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;

            return (
              <div key={step.id} className="flex-1 flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                      isCompleted
                        ? 'bg-success-500 text-white'
                        : isActive
                        ? 'gradient-bg text-white'
                        : 'bg-secondary-200 dark:bg-secondary-700 text-secondary-400'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`mt-2 text-xs font-medium hidden sm:block ${
                      isActive ? 'text-primary-600 dark:text-primary-400' : 'text-secondary-500'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-2 rounded ${
                      currentStep > step.id
                        ? 'bg-success-500'
                        : 'bg-secondary-200 dark:bg-secondary-700'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Step Content */}
      <motion.div
        key={currentStep}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
      >
        {renderStepContent()}
      </motion.div>
    </div>
  );
}
