import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Building2,
  Calendar,
  Shield,
  FileText,
  Clock,
  QrCode,
  CheckCircle,
  ArrowRight,
  Star,
  Users,
  Award,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import LocationAccess from '../components/LocationAccess';

const features = [
  {
    icon: Calendar,
    title: 'Smart Slot Booking',
    description: 'Choose your preferred date, time, and office with real-time availability',
  },
  {
    icon: FileText,
    title: 'Document Upload',
    description: 'Upload and manage your property documents securely online',
  },
  {
    icon: QrCode,
    title: 'QR Code Confirmation',
    description: 'Instant booking confirmation with QR code for quick verification',
  },
  {
    icon: Shield,
    title: 'Secure Process',
    description: 'End-to-end encrypted data transfer and document verification',
  },
  {
    icon: Clock,
    title: 'Time Saving',
    description: 'Skip long queues with pre-scheduled appointments and faster processing',
  },
  {
    icon: CheckCircle,
    title: 'Status Tracking',
    description: 'Track your application status in real-time with instant notifications',
  },
];

const services = [
  { name: 'Land Registration', fee: 'Rs. 5,000' },
  { name: 'House Registration', fee: 'Rs. 5,000' },
  { name: 'Sale Deed', fee: 'Rs. 3,000' },
  { name: 'Gift Deed', fee: 'Rs. 2,000' },
  { name: 'Lease Agreement', fee: 'Rs. 1,000' },
  { name: 'Mortgage Registration', fee: 'Rs. 4,000' },
  { name: 'Partition Deed', fee: 'Rs. 3,500' },
  { name: 'Encumbrance Certificate', fee: 'Rs. 200' },
];

const stats = [
  { value: '50K+', label: 'Appointments Booked' },
  { value: '100+', label: 'Registered Offices' },
  { value: '98%', label: 'Success Rate' },
  { value: '24/7', label: 'Online Support' },
];

const testimonials = [
  {
    name: 'Rajesh Kumar',
    role: 'Property Owner',
    content: 'DeepSlot made my property registration seamless. The QR code confirmation was incredibly convenient.',
    rating: 5,
  },
  {
    name: 'Priya Sharma',
    role: 'Business Owner',
    content: 'No more waiting in long queues! The online document upload saved me multiple trips to the office.',
    rating: 5,
  },
  {
    name: 'Mohammed Ismail',
    role: 'Real Estate Agent',
    content: 'The slot booking system is fantastic. I can now manage multiple registrations efficiently.',
    rating: 5,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen gradient-bg-subtle">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-secondary-200 dark:border-secondary-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-display font-bold gradient-text">DeepSlot</span>
            </Link>
            <div className="hidden md:flex items-center gap-4">
  <LocationAccess />

  <a href="#features" className="btn-ghost">
    Features
  </a>

  <a href="#services" className="btn-ghost">
    Services
  </a>

  <a href="#contact" className="btn-ghost">
    Contact
  </a>

  {/* Citizen Login */}
  <Link to="/login" className="btn-secondary">
    Login / Register
  </Link>

  {/* Staff Login */}
  <Link
    to="/staff-login"
    className="btn-primary flex items-center gap-2"
  >
    <Shield className="w-4 h-4" />
    Staff Login
  </Link>
</div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 hero-gradient" />
        <div className="absolute inset-0 pattern-dots opacity-10" />
        <div className="max-w-7xl mx-auto relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 mb-6">
              <Award className="w-4 h-4" />
              <span className="text-sm font-medium">Government of Andhra Pradesh</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-secondary-900 dark:text-white mb-6">
              Smart Property Registration
              <br />
              <span className="gradient-text">Made Simple</span>
            </h1>
            <p className="text-xl text-secondary-600 dark:text-secondary-400 max-w-2xl mx-auto mb-10">
              Book appointments, upload documents, and complete your property registration
              at Sub-Registrar Offices across Andhra Pradesh with ease.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/register"
                className="btn-primary inline-flex items-center justify-center gap-2"
              >
                Book Your Appointment
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#features"
                className="btn-secondary inline-flex items-center justify-center gap-2"
              >
                Learn More
              </a>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-20"
          >
            {stats.map((stat, index) => (
              <div
                key={index}
                className="glass-card text-center"
              >
                <p className="text-3xl font-display font-bold gradient-text">
                  {stat.value}
                </p>
                <p className="text-secondary-600 dark:text-secondary-400 mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="section-title">Why Choose DeepSlot?</h2>
            <p className="section-subtitle">
              Experience a modern, secure, and efficient property registration process
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="card-hover p-6"
                >
                  <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-secondary-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-secondary-600 dark:text-secondary-400">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-4 bg-primary-50 dark:bg-secondary-900/50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="section-title">How It Works</h2>
            <p className="section-subtitle">
              Complete your property registration in four simple steps
            </p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: 1, title: 'Create Account', desc: 'Register with your details' },
              { step: 2, title: 'Select Service', desc: 'Choose your registration type' },
              { step: 3, title: 'Book Slot', desc: 'Pick date, time & office' },
              { step: 4, title: 'Complete', desc: 'Visit office with QR code' },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="w-16 h-16 rounded-full gradient-bg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-white">{item.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-secondary-600 dark:text-secondary-400">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="section-title">Available Services</h2>
            <p className="section-subtitle">
              Comprehensive property registration services across Andhra Pradesh
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {services.map((service, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="card p-6 text-center"
              >
                <Building2 className="w-8 h-8 text-primary-500 mx-auto mb-3" />
                <h3 className="font-semibold text-secondary-900 dark:text-white mb-1">
                  {service.name}
                </h3>
                <p className="text-primary-600 dark:text-primary-400 font-medium">
                  {service.fee}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 px-4 bg-primary-50 dark:bg-secondary-900/50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="section-title">What People Say</h2>
            <p className="section-subtitle">
              Trusted by thousands of citizens across Andhra Pradesh
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="card p-6"
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-warning-500 text-warning-500" />
                  ))}
                </div>
                <p className="text-secondary-600 dark:text-secondary-400 mb-4">
                  "{testimonial.content}"
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-secondary-900 dark:text-white">
                      {testimonial.name}
                    </p>
                    <p className="text-sm text-secondary-500">{testimonial.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="section-title mb-6">Need Assistance?</h2>
              <p className="text-secondary-600 dark:text-secondary-400 mb-8">
                Our support team is available to help you with any questions about
                property registration and using DeepSlot.
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                    <Phone className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-medium text-secondary-900 dark:text-white">
                      Helpline Number
                    </p>
                    <p className="text-secondary-600 dark:text-secondary-400">
                      1800-XXX-XXXX (Toll Free)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                    <Mail className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-medium text-secondary-900 dark:text-white">
                      Email Support
                    </p>
                    <p className="text-secondary-600 dark:text-secondary-400">
                      support@deepslot.gov.in
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-medium text-secondary-900 dark:text-white">
                      Head Office
                    </p>
                    <p className="text-secondary-600 dark:text-secondary-400">
                      Amaravati, Andhra Pradesh
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="card p-8"
            >
              <h3 className="text-xl font-semibold text-secondary-900 dark:text-white mb-6">
                Send us a message
              </h3>
              <form className="space-y-4">
                <input
                  type="text"
                  placeholder="Your Name"
                  className="input-field"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  className="input-field"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  className="input-field"
                />
                <textarea
                  placeholder="Your Message"
                  rows={4}
                  className="input-field resize-none"
                />
                <button type="submit" className="btn-primary w-full">
                  Send Message
                </button>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card text-center"
          >
            <h2 className="text-3xl font-display font-bold text-secondary-900 dark:text-white mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-secondary-600 dark:text-secondary-400 mb-8">
              Join thousands of citizens who have simplified their property registration process.
            </p>
            <Link to="/register" className="btn-primary inline-flex items-center gap-2">
              Create Your Account
              <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondary-900 dark:bg-secondary-950 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <Link to="/" className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-display font-bold">DeepSlot</span>
              </Link>
              <p className="text-secondary-400 text-sm">
                Smart property registration platform for Sub-Registrar Offices across Andhra Pradesh.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-secondary-400 text-sm">
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#services" className="hover:text-white transition-colors">Services</a></li>
                <li><a href="#contact" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Services</h4>
              <ul className="space-y-2 text-secondary-400 text-sm">
                <li>Land Registration</li>
                <li>House Registration</li>
                <li>Sale Deed</li>
                <li>Gift Deed</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-secondary-400 text-sm">
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
                <li>Disclaimer</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-secondary-800 mt-8 pt-8 text-center text-secondary-400 text-sm">
            <p>&copy; {new Date().getFullYear()} DeepSlot. Government of Andhra Pradesh. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
