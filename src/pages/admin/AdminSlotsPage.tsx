import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Plus,
  ChevronLeft,
  ChevronRight,
  Building2,
  Clock,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';
import type { Office, Service, Slot } from '../../types';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  isWeekend,
  isBefore,
  startOfDay,
} from 'date-fns';

export default function AdminSlotsPage() {
  const [loading, setLoading] = useState(true);
  const [offices, setOffices] = useState<Office[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedOffice, setSelectedOffice] = useState<Office | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [newSlot, setNewSlot] = useState({
    date: '',
    start_time: '09:00',
    end_time: '10:00',
    capacity: 10,
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedOffice && selectedService) {
      fetchSlots();
    }
  }, [selectedOffice, selectedService, currentMonth]);

  async function fetchInitialData() {
    try {
      const [officesRes, servicesRes] = await Promise.all([
        supabase.from('offices').select('*').eq('is_active', true),
        supabase.from('services').select('*').eq('is_active', true),
      ]);

      if (officesRes.data) setOffices(officesRes.data as Office[]);
      if (servicesRes.data) setServices(servicesRes.data as Service[]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchSlots() {
    if (!selectedOffice || !selectedService) return;

    const startDate = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
    const endDate = format(endOfMonth(currentMonth), 'yyyy-MM-dd');

    try {
      const { data } = await supabase
        .from('slots')
        .select('*')
        .eq('office_id', selectedOffice.id)
        .eq('service_id', selectedService.id)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date')
        .order('start_time');

      if (data) setSlots(data as Slot[]);
    } catch (error) {
      console.error('Error fetching slots:', error);
    }
  }

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffice || !selectedService) return;

    try {
      const { error } = await supabase.from('slots').insert({
        office_id: selectedOffice.id,
        service_id: selectedService.id,
        date: newSlot.date,
        start_time: newSlot.start_time,
        end_time: newSlot.end_time,
        capacity: newSlot.capacity,
        booked_count: 0,
        status: 'available',
        is_active: true,
      });

      if (error) throw error;

      toast.success('Slot created successfully');
      setShowModal(false);
      fetchSlots();
    } catch (error: any) {
      console.error('Error creating slot:', error);
      toast.error(error.message || 'Failed to create slot');
    }
  };

  const handleGenerateSlots = async () => {
    if (!selectedOffice || !selectedService) return;

    setGenerating(true);
    const startDate = startOfMonth(currentMonth);
    const endDate = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    const slotsToCreate = [];
    const workingHours = selectedOffice.working_hours;

    for (const day of days) {
      // Skip weekends
      if (isWeekend(day)) continue;

      // Create slots from 9 AM to 5 PM with 1-hour duration
      const startHour = 9;
      const endHour = 17;
      const lunchStart = 13;
      const lunchEnd = 14;

      for (let hour = startHour; hour < endHour; hour++) {
        // Skip lunch hour
        if (hour >= lunchStart && hour < lunchEnd) continue;

        slotsToCreate.push({
          office_id: selectedOffice.id,
          service_id: selectedService.id,
          date: format(day, 'yyyy-MM-dd'),
          start_time: `${hour.toString().padStart(2, '0')}:00`,
          end_time: `${(hour + 1).toString().padStart(2, '0')}:00`,
          capacity: 10,
          booked_count: 0,
          status: 'available',
          is_active: true,
        });
      }
    }

    try {
      const { error } = await supabase.from('slots').upsert(slotsToCreate, {
        onConflict: 'office_id,service_id,date,start_time',
      });

      if (error) throw error;

      toast.success(`Generated ${slotsToCreate.length} slots for ${format(currentMonth, 'MMMM yyyy')}`);
      fetchSlots();
    } catch (error: any) {
      console.error('Error generating slots:', error);
      toast.error(error.message || 'Failed to generate slots');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (!confirm('Are you sure you want to delete this slot?')) return;

    try {
      const { error } = await supabase
        .from('slots')
        .update({ is_active: false })
        .eq('id', slotId);

      if (error) throw error;
      toast.success('Slot deleted');
      fetchSlots();
    } catch (error: any) {
      console.error('Error deleting slot:', error);
      toast.error(error.message || 'Failed to delete slot');
    }
  };

  const getSlotsForDate = (date: Date): Slot[] => {
    return slots.filter((slot) => isSameDay(new Date(slot.date), date));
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
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-secondary-900 dark:text-white">
          Slot Management
        </h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-1">
          Create and manage appointment slots
        </p>
      </motion.div>

      {/* Office and Service Selection */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid sm:grid-cols-2 gap-4 mb-6"
      >
        <div className="card p-4">
          <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
            Select Office
          </label>
          <select
            value={selectedOffice?.id || ''}
            onChange={(e) => {
              const office = offices.find((o) => o.id === e.target.value);
              setSelectedOffice(office || null);
            }}
            className="input-field"
          >
            <option value="">Choose an office...</option>
            {offices.map((office) => (
              <option key={office.id} value={office.id}>
                {office.name}
              </option>
            ))}
          </select>
        </div>

        <div className="card p-4">
          <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
            Select Service
          </label>
          <select
            value={selectedService?.id || ''}
            onChange={(e) => {
              const service = services.find((s) => s.id === e.target.value);
              setSelectedService(service || null);
            }}
            className="input-field"
          >
            <option value="">Choose a service...</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </div>
      </motion.div>

      {selectedOffice && selectedService && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-6 mb-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date())}
                  className="btn-ghost text-sm"
                >
                  Today
                </button>
                <button
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={handleGenerateSlots}
                disabled={generating}
                className="btn-primary flex items-center gap-2"
              >
                {generating ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <RefreshCw className="w-5 h-5" />
                )}
                Auto-generate Slots
              </button>
              <button
                onClick={() => setShowModal(true)}
                className="btn-secondary flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add Slot
              </button>
            </div>

            {/* Calendar Grid */}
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
              {eachDayOfInterval({
                start: startOfMonth(currentMonth),
                end: endOfMonth(currentMonth),
              }).map((day) => {
                const daySlots = getSlotsForDate(day);
                const totalCapacity = daySlots.reduce((sum, s) => sum + s.capacity, 0);
                const totalBooked = daySlots.reduce((sum, s) => sum + s.booked_count, 0);
                const isPast = isBefore(day, startOfDay(new Date()));

                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-[80px] p-2 rounded-lg border ${
                      isPast
                        ? 'border-secondary-100 dark:border-secondary-800 bg-secondary-50 dark:bg-secondary-900/50'
                        : isToday(day)
                        ? 'border-primary-300 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-secondary-200 dark:border-secondary-700 hover:border-primary-300'
                    }`}
                  >
                    <p className={`text-sm font-medium ${
                      isToday(day)
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-secondary-600 dark:text-secondary-400'
                    }`}>
                      {format(day, 'd')}
                    </p>
                    {daySlots.length > 0 && (
                      <div className="mt-1">
                        <p className="text-xs text-secondary-500">
                          {daySlots.length} slots
                        </p>
                        <p className="text-xs font-medium text-success-600">
                          {totalBooked}/{totalCapacity} booked
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Slots Table */}
            <div className="mt-8">
              <h3 className="font-semibold text-secondary-900 dark:text-white mb-4">
                All Slots for {format(currentMonth, 'MMMM yyyy')}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-secondary-50 dark:bg-secondary-800/50">
                    <tr>
                      <th className="text-left px-4 py-3 text-sm font-medium text-secondary-600 dark:text-secondary-400">Date</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-secondary-600 dark:text-secondary-400">Time</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-secondary-600 dark:text-secondary-400">Capacity</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-secondary-600 dark:text-secondary-400">Booked</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-secondary-600 dark:text-secondary-400">Status</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-secondary-600 dark:text-secondary-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-secondary-100 dark:divide-secondary-800">
                    {slots.map((slot) => (
                      <tr key={slot.id} className="hover:bg-secondary-50 dark:hover:bg-secondary-800/50">
                        <td className="px-4 py-3 text-sm text-secondary-900 dark:text-white">
                          {format(new Date(slot.date), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-4 py-3 text-sm text-secondary-600 dark:text-secondary-400">
                          {slot.start_time} - {slot.end_time}
                        </td>
                        <td className="px-4 py-3 text-sm text-secondary-900 dark:text-white">
                          {slot.capacity}
                        </td>
                        <td className="px-4 py-3 text-sm text-secondary-900 dark:text-white">
                          {slot.booked_count}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`badge ${
                            slot.status === 'available' ? 'badge-success' :
                            slot.status === 'full' ? 'badge-warning' :
                            'badge-error'
                          }`}>
                            {slot.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleDeleteSlot(slot.id)}
                            className="p-2 rounded-lg hover:bg-error-50 dark:hover:bg-error-900/20"
                          >
                            <Trash2 className="w-4 h-4 text-error-500" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {slots.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-secondary-500">
                          No slots found. Use "Auto-generate Slots" to create slots for this month.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        </>
      )}

      {/* Create Slot Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card p-6 w-full max-w-md"
          >
            <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-6">
              Create New Slot
            </h2>
            <form onSubmit={handleCreateSlot} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={newSlot.date}
                  onChange={(e) => setNewSlot({ ...newSlot, date: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={newSlot.start_time}
                    onChange={(e) => setNewSlot({ ...newSlot, start_time: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={newSlot.end_time}
                    onChange={(e) => setNewSlot({ ...newSlot, end_time: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                  Capacity
                </label>
                <input
                  type="number"
                  value={newSlot.capacity}
                  onChange={(e) => setNewSlot({ ...newSlot, capacity: parseInt(e.target.value) })}
                  className="input-field"
                  min={1}
                  required
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-ghost flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1">
                  Create Slot
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
