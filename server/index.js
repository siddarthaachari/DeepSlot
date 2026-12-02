require("dotenv").config();
const PORT = process.env.PORT || 5000;

const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const { Resend } = require("resend");
const resend = new Resend(process.env.RESEND_API_KEY);

const paymentRoutes = require("./routes/payment");

const { v4: uuidv4 } = require("uuid");
const QRCode = require("qrcode");
const axios = require("axios");

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const aiRoute = require("./routes/ai");

const app = express();
app.use(express.json());

// Allow local frontend origins during development. Use permissive CORS for dev.
app.use(cors({ origin: true }));

app.use("/api/ai", aiRoute);
app.use("/api/payment", paymentRoutes);

const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

const dbFile = require('./dbFile');
let useMongoose = false;

// transporter.verify((error, success) => {
//   if (error) {
//     console.error("SMTP Verify Error:", error);
//   } else {
//     console.log("SMTP Server is ready");
//   }
// });
// transporter.verify(function (error, success) {
//   if (error) {
//     console.log("Email Error:", error);
//   } else {
//     console.log("✅ Email Server Ready");
//   }
// });
let User = null;

const DATA_DIR = path.join(__dirname, 'data');
const SERVICES_FILE = path.join(DATA_DIR, 'services.json');
const SLOTS_FILE = path.join(DATA_DIR, 'slots.json');
const APPOINTMENTS_FILE = path.join(DATA_DIR, 'appointments.json');
const NOTIFICATIONS_FILE = path.join(
  DATA_DIR,
  'notifications.json'
);

const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DOCUMENTS_DIR = path.join(UPLOADS_DIR, 'documents');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

if (!fs.existsSync(DOCUMENTS_DIR)) {
  fs.mkdirSync(DOCUMENTS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, DOCUMENTS_DIR);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;

    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,

  limits: {
    fileSize: 10 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Only PDF, JPG, JPEG and PNG files are allowed'
        )
      );
    }
  }
});

function readData(filePath) {
  if (!fs.existsSync(filePath)) return [];
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    console.error('Failed to read data file', filePath, error);
    return [];
  }
}

function writeData(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function formatIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDatesBetween(startDate, endDate) {
  const dates = [];
  const current = new Date(startDate);
  const last = new Date(endDate);
  current.setHours(0, 0, 0, 0);
  last.setHours(0, 0, 0, 0);

  while (current <= last) {
    dates.push(formatIsoDate(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}
function normalizeSlotStatus(slot) {
  if (!slot.is_active) {
    return 'blocked';
  }

  if (slot.booked_count >= slot.capacity) {
    return 'full';
  }

  return 'available';
}


function ensureSyntheticSlots(office_id, service_id, start_date, end_date) {
  if (!office_id || !service_id || !start_date || !end_date) return;
  const slots = readData(SLOTS_FILE);
  const existingKeys = new Set(
    slots
      .filter((slot) => slot.office_id === office_id && slot.service_id === service_id)
      .map((slot) => `${slot.office_id}|${slot.service_id}|${slot.date}`)
  );

  const slotTimes = [
    ['09:00', '10:00'],
    ['10:00', '11:00'],
    ['11:00', '12:00'],
    ['12:00', '13:00'],
    ['13:00', '14:00'],
    ['14:00', '15:00'],
    ['15:00', '16:00'],
    ['16:00', '17:00'],
    ['17:00', '18:00'],
    ['18:00', '19:00'],
  ];

  let created = false;
  const dates = getDatesBetween(start_date, end_date);

  dates.forEach((date) => {
    const day = new Date(date).getDay();
    if (day === 0) return; // Sunday is holiday
    if (existingKeys.has(`${office_id}|${service_id}|${date}`)) return;

    slotTimes.forEach(([start_time, end_time], index) => {
      slots.push({
        id: `synthetic-${office_id}-${service_id}-${date}-${index}`,
        office_id,
        service_id,
        officer_id: null,
        date,
        start_time,
        end_time,
        capacity: 50,
        booked_count: 0,
        is_active: true,
        status: 'available',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    });
    created = true;
  });

  if (created) {
    writeData(SLOTS_FILE, slots);
  }
}
function getUserById(id) {
  const users = readData(path.join(DATA_DIR, 'users.json'));

  console.log("Searching user id:", id);
  console.log("Available users:", users);

  return users.find(user => String(user.id) === String(id)) || null;
}

function enrichAppointment(appointment) {

  const office = readData(
    path.join(DATA_DIR, 'offices.json')
  ).find(
    (o) => String(o.id) === String(appointment.office_id)
  ) || null;

  const service = readData(
    SERVICES_FILE
  ).find(
    (s) => String(s.id) === String(appointment.service_id)
  ) || null;

  const profile = getUserById(appointment.user_id);

  console.log("Enriching appointment:", appointment.id);
  console.log("Service ID:", appointment.service_id);
  console.log("Service found:", service);

  return {
    ...appointment,

    office,

    service,

    profile: profile
      ? {
          id: profile.id,
          full_name: profile.fullName,
          role: profile.role,
          email: profile.email,
          phone: profile.phone,
          address: profile.address,
        }
      : null,
  };
}

// Try to connect to MongoDB; if it fails, fall back to file DB.
async function initDb() {
  try {
    console.log('Connecting to MongoDB...');
    console.log('MONGO_URI exists:', !!process.env.MONGO_URI);

    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log('✅ Connected to MongoDB Atlas');

   const userSchema = new mongoose.Schema({
  staffId: {
    type: String,
    unique: true,
    sparse: true,
  },

  email: {
    type: String,
    required: true,
    unique: true,
  },

  passwordHash: {
    type: String,
    required: true,
  },

  fullName: String,
  phone: String,
  address: String,
  officeId: String,

  role: {
    type: String,
    enum: ['citizen', 'officer', 'admin'],
    default: 'citizen',
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

    User = mongoose.models.User || mongoose.model('User', userSchema);

    useMongoose = true;
    console.log('✅ MongoDB mode enabled');
  } catch (err) {
    console.error('❌ MongoDB Connection Failed');
    console.error(err);

    useMongoose = false;
    console.log('⚠️ Using file DB fallback');
  }
}

initDb();

function signJwt(user) {
  const userId = user._id || user.id;

  return jwt.sign(
    {
      id: String(userId),
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'Missing auth' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

app.post(
  '/api/documents/upload',
  authMiddleware,
  upload.fields([
    { name: 'aadhaar', maxCount: 1 },
    { name: 'photo', maxCount: 1 },
    { name: 'property', maxCount: 1 },
    { name: 'saleDeed', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      // Only citizens can upload documents
      if (req.user.role !== 'citizen') {
        return res.status(403).json({
          error: 'Only citizens can upload documents'
        });
      }

      const files = req.files;

      if (!files) {
        return res.status(400).json({
          error: 'No documents uploaded'
        });
      }

      // Check all 4 documents
      const requiredDocuments = [
        'aadhaar',
        'photo',
        'property',
        'saleDeed'
      ];

      for (const documentName of requiredDocuments) {
        if (!files[documentName]) {
          return res.status(400).json({
            error: `Missing ${documentName} document`
          });
        }
      }

      const documentsFile = path.join(
        DATA_DIR,
        'documents.json'
      );

      const existingDocuments =
        readData(documentsFile);

      const appointment_id = req.body.appointment_id;

if (!appointment_id) {
  return res.status(400).json({
    error: 'Appointment ID is required'
  });
}
// =====================================================
// GET DOCUMENTS FOR OFFICER VERIFICATION
// =====================================================

app.get(
  '/api/documents/:appointmentId',
  authMiddleware,
  async (req, res) => {
    try {
      const appointmentId = String(req.params.appointmentId);

      console.log(
        'GET DOCUMENTS FOR APPOINTMENT:',
        appointmentId
      );

      // Get logged-in officer
      let officer;

      if (useMongoose) {
        officer = await User.findById(req.user.id).select(
          '-passwordHash'
        );
      } else {
        officer = await dbFile.findUserById(req.user.id);
      }

      if (!officer) {
        return res.status(404).json({
          error: 'Officer not found'
        });
      }

      // Only officers can access this route
      if (officer.role !== 'officer') {
        return res.status(403).json({
          error: 'Only officers can view documents'
        });
      }

      // Find appointment
      const appointments = readData(
        APPOINTMENTS_FILE
      );

      const appointment = appointments.find(
        (a) =>
          String(a.id) === String(appointmentId)
      );

      if (!appointment) {
        return res.status(404).json({
          error: 'Appointment not found'
        });
      }

      // Officer can only access appointments
      // belonging to their office
      if (
        String(officer.officeId) !==
        String(appointment.office_id)
      ) {
        return res.status(403).json({
          error:
            'You are not authorized to view this appointment'
        });
      }

      // Read documents.json
      const documents = readData(
        path.join(DATA_DIR, 'documents.json')
      );

      const documentRecord = documents.find(
        (doc) =>
          String(doc.appointment_id) ===
          String(appointmentId)
      );

      if (!documentRecord) {
        return res.status(404).json({
          error:
            'Documents not found for this appointment'
        });
      }

      console.log(
        'DOCUMENTS FOUND:',
        documentRecord.id
      );

      res.json(documentRecord);

    } catch (error) {
      console.error(
        'GET OFFICER DOCUMENTS ERROR:',
        error
      );

      res.status(500).json({
        error: 'Failed to load documents'
      });
    }
  }
);

// =====================================================
// OFFICER DOCUMENT VERIFICATION
// =====================================================

app.patch(
  '/api/documents/:appointmentId/verify',
  authMiddleware,
  async (req, res) => {
    try {
      const appointmentId = String(req.params.appointmentId);
      const { action, correction_message } = req.body;

      // Only confirm or request correction
      if (!['confirm', 'correction'].includes(action)) {
        return res.status(400).json({
          error: 'Invalid verification action'
        });
      }

      // Get logged-in officer
      let officer;

      if (useMongoose) {
        officer = await User.findById(req.user.id).select(
          '-passwordHash'
        );
      } else {
        officer = await dbFile.findUserById(req.user.id);
      }

      if (!officer) {
        return res.status(404).json({
          error: 'Officer not found'
        });
      }

      if (officer.role !== 'officer') {
        return res.status(403).json({
          error: 'Only officers can verify documents'
        });
      }

      // Get appointment
      const appointments = readData(APPOINTMENTS_FILE);

      const appointmentIndex = appointments.findIndex(
        (a) => String(a.id) === appointmentId
      );

      if (appointmentIndex === -1) {
        return res.status(404).json({
          error: 'Appointment not found'
        });
      }

      const appointment = appointments[appointmentIndex];

      // Officer must belong to the appointment's office
      if (
        String(officer.officeId) !==
        String(appointment.office_id)
      ) {
        return res.status(403).json({
          error: 'You are not authorized for this office'
        });
      }

      // Get documents
      const documentsFile = path.join(
        DATA_DIR,
        'documents.json'
      );

      const documents = readData(documentsFile);

      const documentIndex = documents.findIndex(
        (doc) =>
          String(doc.appointment_id) ===
          appointmentId
      );

      if (documentIndex === -1) {
        return res.status(404).json({
          error: 'Documents not found'
        });
      }

      const now = new Date().toISOString();

      // =================================================
      // CONFIRM DOCUMENTS
      // =================================================

      if (action === 'confirm') {
        documents[documentIndex].status = 'verified';
        documents[documentIndex].correction_requested = false;
        documents[documentIndex].correction_message = null;
        documents[documentIndex].verified_by =
          String(req.user.id);
        documents[documentIndex].verified_at = now;
        documents[documentIndex].updatedAt = now;

        appointment.status = 'accepted';
        appointment.officer_id = String(req.user.id);
        appointment.updated_at = now;

        appointments[appointmentIndex] = appointment;

        writeData(
          documentsFile,
          documents
        );

        writeData(
          APPOINTMENTS_FILE,
          appointments
        );

        // Notify citizen
        createNotification({
          user_id: String(appointment.user_id),
          title: 'Documents Verified',
          message:
            `Your documents for appointment ${appointment.booking_id} have been verified. Your appointment has been confirmed.`,
          type: 'success',
          appointment_id: appointment.id,
          action_status: 'accepted'
        });

        return res.json({
          success: true,
          message: 'Documents verified and appointment confirmed',
          appointment,
          documents: documents[documentIndex]
        });
      }

      // =================================================
      // REQUEST CORRECTION
      // =================================================

      if (action === 'correction') {

        if (
          !correction_message ||
          !correction_message.trim()
        ) {
          return res.status(400).json({
            error:
              'Please provide a correction message'
          });
        }

        documents[documentIndex].status =
          'correction_requested';

        documents[documentIndex].correction_requested =
          true;

        documents[documentIndex].correction_message =
          correction_message.trim();

        documents[documentIndex].verified_by = null;
        documents[documentIndex].verified_at = null;
        documents[documentIndex].updatedAt = now;

        appointment.status =
          'correction_required';

        appointment.officer_id =
          String(req.user.id);

        appointment.updated_at = now;

        appointments[appointmentIndex] =
          appointment;

        writeData(
          documentsFile,
          documents
        );

        writeData(
          APPOINTMENTS_FILE,
          appointments
        );

        // Notify citizen
        createNotification({
          user_id: String(appointment.user_id),
          title: 'Document Correction Required',
          message:
            `Correction is required for appointment ${appointment.booking_id}: ${correction_message.trim()}`,
          type: 'warning',
          appointment_id: appointment.id,
          action_status: 'correction_required'
        });

        return res.json({
          success: true,
          message: 'Correction request sent to citizen',
          appointment,
          documents: documents[documentIndex]
        });
      }

    } catch (error) {
      console.error(
        'DOCUMENT VERIFICATION ERROR:',
        error
      );

      return res.status(500).json({
        error:
          'Failed to process document verification'
      });
    }
  }
);

const appointments = readData(
  path.join(DATA_DIR, 'appointments.json')
);

const appointment = appointments.find(
  (a) => String(a.id) === String(appointment_id)
);

if (!appointment) {
  return res.status(404).json({
    error: 'Appointment not found'
  });
}

if (String(appointment.user_id) !== String(req.user.id)) {
  return res.status(403).json({
    error: 'You can only upload documents for your own appointment'
  });
}

const documents = {
  id: uuidv4(),

  appointment_id: String(appointment.id),

  user_id: String(req.user.id),

  office_id: String(appointment.office_id),

  aadhaar: {
    filename: files.aadhaar[0].filename,
    originalName: files.aadhaar[0].originalname,
    uploadedAt: new Date().toISOString()
  },

  photo: {
    filename: files.photo[0].filename,
    originalName: files.photo[0].originalname,
    uploadedAt: new Date().toISOString()
  },

  property: {
    filename: files.property[0].filename,
    originalName: files.property[0].originalname,
    uploadedAt: new Date().toISOString()
  },

  saleDeed: {
    filename: files.saleDeed[0].filename,
    originalName: files.saleDeed[0].originalname,
    uploadedAt: new Date().toISOString()
  },

  status: 'pending',

  correction_requested: false,

  correction_message: null,

  verified_by: null,

  verified_at: null,

  createdAt: new Date().toISOString(),

  updatedAt: new Date().toISOString()
};

      existingDocuments.push(documents);

      writeData(
        documentsFile,
        existingDocuments
      );

      console.log(
        'Documents uploaded for user:',
        req.user.id
      );

      return res.status(201).json({
        success: true,
        message: 'Documents uploaded successfully',
        documents
      });

    } catch (error) {
      console.error(
        'DOCUMENT UPLOAD ERROR:',
        error
      );

      return res.status(500).json({
        error: 'Failed to upload documents'
      });
    }
  }
);

app.get('/api/offices', (req, res) => {
  const dataPath = path.join(__dirname, 'data', 'offices.json');
  if (!fs.existsSync(dataPath)) return res.json([]);
  const content = fs.readFileSync(dataPath, 'utf8');
  res.json(JSON.parse(content));
});

// ===============================
// ADMIN OFFICE MANAGEMENT
// ===============================

// Add Office
app.post('/api/admin/offices', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const {
      name,
      code,
      address,
      district,
      state,
      pincode,
      phone,
      email,
    } = req.body;

    if (!name || !code || !address || !district || !state) {
      return res.status(400).json({
        error: 'Name, code, address, district and state are required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const existing = offices.find(
      (office) =>
        String(office.code || '').toLowerCase() ===
        String(code).trim().toLowerCase()
    );

    if (existing) {
      return res.status(400).json({
        error: 'Office code already exists',
      });
    }

    const newOffice = {
      id: uuidv4(),
      name: String(name).trim(),
      code: String(code).trim(),
      address: String(address).trim(),
      district: String(district).trim(),
      state: String(state).trim(),
      pincode: pincode ? String(pincode).trim() : '',
      phone: phone ? String(phone).trim() : '',
      email: email ? String(email).trim() : '',
      is_active: true,
      created_at: new Date().toISOString(),
    };

    offices.push(newOffice);

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.status(201).json(newOffice);

  } catch (error) {
    console.error('ADD OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to add office',
    });
  }
});


// Edit Office
app.put('/api/admin/offices/:id', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const index = offices.findIndex(
      (office) =>
        String(office.id) === String(req.params.id)
    );

    if (index === -1) {
      return res.status(404).json({
        error: 'Office not found',
      });
    }

    const {
      name,
      code,
      address,
      district,
      state,
      pincode,
      phone,
      email,
      is_active,
    } = req.body;

    if (code) {
      const duplicate = offices.find(
        (office, officeIndex) =>
          officeIndex !== index &&
          String(office.code || '').toLowerCase() ===
            String(code).trim().toLowerCase()
      );

      if (duplicate) {
        return res.status(400).json({
          error: 'Office code already exists',
        });
      }
    }

    const office = offices[index];

    offices[index] = {
      ...office,

      ...(name !== undefined && {
        name: String(name).trim(),
      }),

      ...(code !== undefined && {
        code: String(code).trim(),
      }),

      ...(address !== undefined && {
        address: String(address).trim(),
      }),

      ...(district !== undefined && {
        district: String(district).trim(),
      }),

      ...(state !== undefined && {
        state: String(state).trim(),
      }),

      ...(pincode !== undefined && {
        pincode: String(pincode).trim(),
      }),

      ...(phone !== undefined && {
        phone: String(phone).trim(),
      }),

      ...(email !== undefined && {
        email: String(email).trim(),
      }),

      ...(is_active !== undefined && {
        is_active: Boolean(is_active),
      }),

      updated_at: new Date().toISOString(),
    };

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.json(offices[index]);

  } catch (error) {
    console.error('UPDATE OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to update office',
    });
  }
});


// Deactivate / Delete Office
app.delete('/api/admin/offices/:id', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const index = offices.findIndex(
      (office) =>
        String(office.id) === String(req.params.id)
    );

    if (index === -1) {
      return res.status(404).json({
        error: 'Office not found',
      });
    }

    // Soft delete
    offices[index].is_active = false;
    offices[index].updated_at =
      new Date().toISOString();

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.json({
      message: 'Office deactivated successfully',
      office: offices[index],
    });

  } catch (error) {
    console.error('DELETE OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to deactivate office',
    });
  }
});// ===============================
// ADMIN OFFICE MANAGEMENT
// ===============================

// Add Office
app.post('/api/admin/offices', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const {
      name,
      code,
      address,
      district,
      state,
      pincode,
      phone,
      email,
    } = req.body;

    if (!name || !code || !address || !district || !state) {
      return res.status(400).json({
        error: 'Name, code, address, district and state are required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const existing = offices.find(
      (office) =>
        String(office.code || '').toLowerCase() ===
        String(code).trim().toLowerCase()
    );

    if (existing) {
      return res.status(400).json({
        error: 'Office code already exists',
      });
    }

    const newOffice = {
      id: uuidv4(),
      name: String(name).trim(),
      code: String(code).trim(),
      address: String(address).trim(),
      district: String(district).trim(),
      state: String(state).trim(),
      pincode: pincode ? String(pincode).trim() : '',
      phone: phone ? String(phone).trim() : '',
      email: email ? String(email).trim() : '',
      is_active: true,
      created_at: new Date().toISOString(),
    };

    offices.push(newOffice);

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.status(201).json(newOffice);

  } catch (error) {
    console.error('ADD OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to add office',
    });
  }
});


// Edit Office
app.put('/api/admin/offices/:id', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const index = offices.findIndex(
      (office) =>
        String(office.id) === String(req.params.id)
    );

    if (index === -1) {
      return res.status(404).json({
        error: 'Office not found',
      });
    }

    const {
      name,
      code,
      address,
      district,
      state,
      pincode,
      phone,
      email,
      is_active,
    } = req.body;

    if (code) {
      const duplicate = offices.find(
        (office, officeIndex) =>
          officeIndex !== index &&
          String(office.code || '').toLowerCase() ===
            String(code).trim().toLowerCase()
      );

      if (duplicate) {
        return res.status(400).json({
          error: 'Office code already exists',
        });
      }
    }

    const office = offices[index];

    offices[index] = {
      ...office,

      ...(name !== undefined && {
        name: String(name).trim(),
      }),

      ...(code !== undefined && {
        code: String(code).trim(),
      }),

      ...(address !== undefined && {
        address: String(address).trim(),
      }),

      ...(district !== undefined && {
        district: String(district).trim(),
      }),

      ...(state !== undefined && {
        state: String(state).trim(),
      }),

      ...(pincode !== undefined && {
        pincode: String(pincode).trim(),
      }),

      ...(phone !== undefined && {
        phone: String(phone).trim(),
      }),

      ...(email !== undefined && {
        email: String(email).trim(),
      }),

      ...(is_active !== undefined && {
        is_active: Boolean(is_active),
      }),

      updated_at: new Date().toISOString(),
    };

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.json(offices[index]);

  } catch (error) {
    console.error('UPDATE OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to update office',
    });
  }
});


// Deactivate / Delete Office
app.delete('/api/admin/offices/:id', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const index = offices.findIndex(
      (office) =>
        String(office.id) === String(req.params.id)
    );

    if (index === -1) {
      return res.status(404).json({
        error: 'Office not found',
      });
    }

    // Soft delete
    offices[index].is_active = false;
    offices[index].updated_at =
      new Date().toISOString();

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.json({
      message: 'Office deactivated successfully',
      office: offices[index],
    });

  } catch (error) {
    console.error('DELETE OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to deactivate office',
    });
  }
});// ===============================
// ADMIN OFFICE MANAGEMENT
// ===============================

// Add Office
app.post('/api/admin/offices', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const {
      name,
      code,
      address,
      district,
      state,
      pincode,
      phone,
      email,
    } = req.body;

    if (!name || !code || !address || !district || !state) {
      return res.status(400).json({
        error: 'Name, code, address, district and state are required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const existing = offices.find(
      (office) =>
        String(office.code || '').toLowerCase() ===
        String(code).trim().toLowerCase()
    );

    if (existing) {
      return res.status(400).json({
        error: 'Office code already exists',
      });
    }

    const newOffice = {
      id: uuidv4(),
      name: String(name).trim(),
      code: String(code).trim(),
      address: String(address).trim(),
      district: String(district).trim(),
      state: String(state).trim(),
      pincode: pincode ? String(pincode).trim() : '',
      phone: phone ? String(phone).trim() : '',
      email: email ? String(email).trim() : '',
      is_active: true,
      created_at: new Date().toISOString(),
    };

    offices.push(newOffice);

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.status(201).json(newOffice);

  } catch (error) {
    console.error('ADD OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to add office',
    });
  }
});


// Edit Office
app.put('/api/admin/offices/:id', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const index = offices.findIndex(
      (office) =>
        String(office.id) === String(req.params.id)
    );

    if (index === -1) {
      return res.status(404).json({
        error: 'Office not found',
      });
    }

    const {
      name,
      code,
      address,
      district,
      state,
      pincode,
      phone,
      email,
      is_active,
    } = req.body;

    if (code) {
      const duplicate = offices.find(
        (office, officeIndex) =>
          officeIndex !== index &&
          String(office.code || '').toLowerCase() ===
            String(code).trim().toLowerCase()
      );

      if (duplicate) {
        return res.status(400).json({
          error: 'Office code already exists',
        });
      }
    }

    const office = offices[index];

    offices[index] = {
      ...office,

      ...(name !== undefined && {
        name: String(name).trim(),
      }),

      ...(code !== undefined && {
        code: String(code).trim(),
      }),

      ...(address !== undefined && {
        address: String(address).trim(),
      }),

      ...(district !== undefined && {
        district: String(district).trim(),
      }),

      ...(state !== undefined && {
        state: String(state).trim(),
      }),

      ...(pincode !== undefined && {
        pincode: String(pincode).trim(),
      }),

      ...(phone !== undefined && {
        phone: String(phone).trim(),
      }),

      ...(email !== undefined && {
        email: String(email).trim(),
      }),

      ...(is_active !== undefined && {
        is_active: Boolean(is_active),
      }),

      updated_at: new Date().toISOString(),
    };

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.json(offices[index]);

  } catch (error) {
    console.error('UPDATE OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to update office',
    });
  }
});


// Deactivate / Delete Office
app.delete('/api/admin/offices/:id', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const officesPath = path.join(
      DATA_DIR,
      'offices.json'
    );

    const offices = readData(officesPath);

    const index = offices.findIndex(
      (office) =>
        String(office.id) === String(req.params.id)
    );

    if (index === -1) {
      return res.status(404).json({
        error: 'Office not found',
      });
    }

    // Soft delete
    offices[index].is_active = false;
    offices[index].updated_at =
      new Date().toISOString();

    fs.writeFileSync(
      officesPath,
      JSON.stringify(offices, null, 2)
    );

    res.json({
      message: 'Office deactivated successfully',
      office: offices[index],
    });

  } catch (error) {
    console.error('DELETE OFFICE ERROR:', error);

    res.status(500).json({
      error: 'Failed to deactivate office',
    });
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { email, password, fullName, role, phone, address, officeId } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email & password required' });
  try {
    if (useMongoose) {
      const existing = await User.findOne({ email });
      if (existing) return res.status(400).json({ error: 'User already exists' });
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      const user = await User.create({ email, passwordHash, fullName, role, phone, address, officeId });
      const token = signJwt(user);
      res.json({ token, profile: { id: user._id, full_name: user.fullName, role: user.role, email: user.email, phone: user.phone, address: user.address, office_id: user.officeId } });
    } else {
      const existing = await dbFile.findUserByEmail(email);
      if (existing) return res.status(400).json({ error: 'User already exists' });
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      const user = await dbFile.createUser({ email, passwordHash, fullName, role, phone, address, officeId });
      const token = signJwt({ id: user.id, email: user.email });
      res.json({ token, profile: { id: user.id, full_name: user.fullName, role: user.role, email: user.email, phone: user.phone, address: user.address, office_id: user.officeId } });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email & password required' });
  try {
    if (useMongoose) {
      const user = await User.findOne({ email });
      if (!user) return res.status(400).json({ error: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
      const token = signJwt(user);
      res.json({ token, profile: { id: user._id, full_name: user.fullName, role: user.role, email: user.email, phone: user.phone, address: user.address, office_id: user.officeId } });
    } else {
      const user = await dbFile.findUserByEmail(email);
      if (!user) return res.status(400).json({ error: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
      const token = signJwt({ id: user.id, email: user.email });
      res.json({ token, profile: { id: user.id, full_name: user.fullName, role: user.role, email: user.email, phone: user.phone, address: user.address, office_id: user.officeId } });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =====================================================
// STAFF LOGIN - OFFICER / ADMIN
// =====================================================

app.post('/api/auth/staff-login', async (req, res) => {
  const { staffId, password } = req.body;

  if (!staffId || !password) {
    return res.status(400).json({
      error: 'Staff ID and password are required',
    });
  }

  try {
    let user = null;

    if (useMongoose) {
      // Staff ID can be staffId or email
      user = await User.findOne({
        $or: [
          { staffId: staffId.trim() },
          { email: staffId.trim().toLowerCase() },
        ],
      });
    } else {
      // File DB fallback
      const users = readData(
        path.join(DATA_DIR, 'users.json')
      );

      user =
        users.find(
          (u) =>
            String(u.staffId || '').toLowerCase() ===
              staffId.trim().toLowerCase() ||
            String(u.email || '').toLowerCase() ===
              staffId.trim().toLowerCase()
        ) || null;
    }

    if (!user) {
      return res.status(401).json({
        error: 'Invalid Staff ID or password',
      });
    }

    // Only officer and admin can use Staff Login
   console.log('========== STAFF LOGIN DEBUG ==========');
console.log('Staff ID entered:', staffId);
console.log('User found:', !!user);
console.log('User ID:', user?._id || user?.id);
console.log('User email:', user?.email);
console.log('User role:', user?.role);
console.log('User staffId:', user?.staffId);
console.log('========================================');

if (
  user.role !== 'officer' &&
  user.role !== 'admin'
) {
  return res.status(403).json({
    error: 'This account is not authorized for staff access',
  });
}

    const passwordHash =
      useMongoose
        ? user.passwordHash
        : user.passwordHash;

    const passwordValid = await bcrypt.compare(
      password,
      passwordHash
    );

    if (!passwordValid) {
      return res.status(401).json({
        error: 'Invalid Staff ID or password',
      });
    }

    const token = signJwt({
      id: user._id || user.id,
      email: user.email,
    });

    const profile = {
      id: user._id || user.id,
      full_name: user.fullName,
      role: user.role,
      email: user.email,
      phone: user.phone,
      address: user.address,
      office_id: user.officeId || null,
      staff_id: user.staffId || user.email,
    };

    return res.json({
      token,
      profile,
    });

  } catch (error) {
    console.error('STAFF LOGIN ERROR:', error);

    return res.status(500).json({
      error: 'Server error during staff login',
    });
  }
});

app.get('/api/admin/offices/stats', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const offices = readData(
      path.join(DATA_DIR, 'offices.json')
    );

    const appointments = readData(
      APPOINTMENTS_FILE
    );

    const slots = readData(
      SLOTS_FILE
    );

    const users = readData(
      path.join(DATA_DIR, 'users.json')
    );

    const today = new Date()
      .toISOString()
      .split('T')[0];

    const result = offices.map((office) => {

      const officeAppointments =
        appointments.filter(
          (a) =>
            String(a.office_id) ===
            String(office.id)
        );

      const officeSlots =
        slots.filter(
          (s) =>
            String(s.office_id) ===
            String(office.id)
        );

      const officers =
        users.filter(
          (u) =>
            u.role === 'officer' &&
            String(u.officeId) ===
            String(office.id)
        );

      const todayAppointments =
        officeAppointments.filter(
          (a) =>
            String(a.scheduled_date) ===
            String(today)
        );

      const pending =
        officeAppointments.filter(
          (a) =>
            a.status === 'pending' ||
            a.status === 'confirmed'
        );

      const completed =
        officeAppointments.filter(
          (a) =>
            a.status === 'completed'
        );

      const cancelled =
        officeAppointments.filter(
          (a) =>
            a.status === 'cancelled'
        );

      const totalCapacity =
        officeSlots.reduce(
          (total, slot) =>
            total +
            Number(slot.capacity || 0),
          0
        );

      const totalBooked =
        officeSlots.reduce(
          (total, slot) =>
            total +
            Number(slot.booked_count || 0),
          0
        );

      return {
        ...office,

        statistics: {
          total_registrations:
            officeAppointments.length,

          today_registrations:
            todayAppointments.length,

          pending_registrations:
            pending.length,

          completed_registrations:
            completed.length,

          cancelled_registrations:
            cancelled.length,

          total_slots:
            officeSlots.length,

          total_capacity:
            totalCapacity,

          booked_slots:
            totalBooked,

          available_capacity:
            Math.max(
              totalCapacity - totalBooked,
              0
            ),

          officers:
            officers.length,
        },
      };
    });

    res.json(result);

  } catch (error) {

    console.error(
      'ADMIN OFFICE STATS ERROR:',
      error
    );

    res.status(500).json({
      error: 'Failed to load office statistics',
    });
  }
});

app.get('/api/profile', authMiddleware, async (req, res) => {
  try {
    if (useMongoose) {
      const user = await User.findById(req.user.id).select('-passwordHash');
      if (!user) return res.status(404).json({ error: 'Not found' });
      res.json({ id: user._id, full_name: user.fullName, role: user.role, email: user.email, phone: user.phone, address: user.address, office_id: user.officeId });
    } else {
      const user = await dbFile.findUserById(req.user.id);
      if (!user) return res.status(404).json({ error: 'Not found' });
      res.json({ id: user.id, full_name: user.fullName, role: user.role, email: user.email, phone: user.phone, address: user.address, office_id: user.officeId });
    }
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/services', (req, res) => {
  const services = readData(SERVICES_FILE);
  res.json(services);
});

app.get('/api/slots', (req, res) => {
  const office_id = Array.isArray(req.query.office_id) ? req.query.office_id[0] : req.query.office_id;
  const service_id = Array.isArray(req.query.service_id) ? req.query.service_id[0] : req.query.service_id;
  const start_date = Array.isArray(req.query.start_date) ? req.query.start_date[0] : req.query.start_date;
  const end_date = Array.isArray(req.query.end_date) ? req.query.end_date[0] : req.query.end_date;

  if (office_id && service_id && start_date && end_date) {
    ensureSyntheticSlots(office_id, service_id, start_date, end_date);
  }

  const slots = readData(SLOTS_FILE).map((slot) => ({
    ...slot,
    status: normalizeSlotStatus(slot),
  }));

  const filtered = slots.filter((slot) => {
    if (office_id && slot.office_id !== office_id) return false;
    if (service_id && slot.service_id !== service_id) return false;
    if (start_date && slot.date < start_date) return false;
    if (end_date && slot.date > end_date) return false;
    const slotDate = new Date(slot.date);
    if (slotDate.getDay() === 0) return false; // don't show Sunday slots
    return true;
  });

  res.json(filtered);
});
  // Get single appointment by ID
// =====================================================
// GET SINGLE APPOINTMENT BY ID
// =====================================================

// Get single appointment by ID
app.get('/api/appointments/:id', authMiddleware, async (req, res) => {
  try {
    const appointmentId = String(req.params.id);

    console.log("GET SINGLE APPOINTMENT");
    console.log("Appointment ID:", appointmentId);

    const appointments = readData(APPOINTMENTS_FILE);

    const appointment = appointments.find(
      (appt) => String(appt.id) === appointmentId
    );

    if (!appointment) {
      console.log("❌ Appointment not found:", appointmentId);

      return res.status(404).json({
        error: "Appointment not found"
      });
    }

    const enriched = enrichAppointment(appointment);

    console.log("✅ Appointment found:", enriched);

    res.json(enriched);

  } catch (err) {
    console.error("GET SINGLE APPOINTMENT ERROR:", err);

    res.status(500).json({
      error: "Server error"
    });
  }
});

// =====================================================
// GET ALL APPOINTMENTS FOR CURRENT USER/OFFICER
// =====================================================

app.get('/api/appointments', authMiddleware, async (req, res) => {
  try {
    let user;

    if (useMongoose) {
      user = await User.findById(req.user.id).select('-passwordHash');
    } else {
      user = await dbFile.findUserById(req.user.id);
    }

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    const appointments = readData(APPOINTMENTS_FILE);

    // Check if frontend requested a specific appointment
    const appointmentId = req.query.appointment_id;

    let results = [];

    if (appointmentId) {
      results = appointments.filter(
        (appt) => String(appt.id) === String(appointmentId)
      );

      // Security: citizen can only access their own appointment
      if (user.role !== 'officer') {
        results = results.filter(
          (appt) => String(appt.user_id) === String(user.id)
        );
      }

    } else {

      // Normal dashboard request
      if (user.role === 'officer') {

        if (user.officeId) {
          results = appointments.filter(
            (appt) => appt.office_id === user.officeId
          );
        } else {
          results = appointments;
        }

      } else {

        results = appointments.filter(
          (appt) => String(appt.user_id) === String(user.id)
        );

      }
    }

    const enriched = results.map(enrichAppointment);

    console.log("GET APPOINTMENTS");
    console.log("Requested appointment ID:", appointmentId);
    console.log("Results:", enriched.length);

    res.json(enriched);

  } catch (err) {
    console.error('GET APPOINTMENTS ERROR:', err);

    res.status(500).json({
      error: 'Server error'
    });
  }
});

app.post('/api/appointments', authMiddleware, async (req, res) => {
  console.log("========== CREATE APPOINTMENT API CALLED ==========");
  console.log("Request body:", req.body);
  console.log("Using MongoDB:", useMongoose);
  console.log("Appointments file:", APPOINTMENTS_FILE);

  const {
    office_id,
    service_id,
    slot_id,
    user_id,
    status,
    scheduled_date,
    scheduled_time,
    notes
  } = req.body;

  if (!office_id || !service_id || !slot_id || !user_id) {
    return res.status(400).json({
      error: 'Missing required appointment fields'
    });
  }

  try {

    // Generate Booking ID
    const booking_id =
      uuidv4().substring(0, 8).toUpperCase();

    // Generate QR Code
    const qr_code = await QRCode.toDataURL(booking_id);

const qr_base64 = qr_code.replace(
  /^data:image\/png;base64,/,
  ""
);

    const appointments =
      readData(APPOINTMENTS_FILE);

    const slots =
      readData(SLOTS_FILE);

    const slotIndex =
      slots.findIndex(
        (slot) => slot.id === slot_id
      );

    if (slotIndex === -1) {
      return res.status(404).json({
        error: 'Slot not found'
      });
    }

    const selectedSlot =
      slots[slotIndex];

    if (
      selectedSlot.booked_count >=
      selectedSlot.capacity
    ) {
      return res.status(400).json({
        error: 'Slot already full'
      });
    }

    selectedSlot.booked_count += 1;

    selectedSlot.status =
      normalizeSlotStatus(
        selectedSlot
      );

    slots[slotIndex] =
      selectedSlot;

    writeData(
      SLOTS_FILE,
      slots
    );

    const newAppointment = {
      id: Date.now().toString(),
      booking_id,
      user_id,
      office_id,
      service_id,
      slot_id,
      officer_id: null,
      status,
      scheduled_date,
      scheduled_time,
      qr_code,
      notes: notes || null,
      created_at:
        new Date().toISOString(),
      updated_at:
        new Date().toISOString(),
    };

    appointments.push(
  newAppointment
);

writeData(
  APPOINTMENTS_FILE,
  appointments
);

// Create notification
// Create notification for citizen
createNotification({
  user_id: user_id,
  title: 'Appointment Confirmed',
  message: `Your appointment ${booking_id} has been successfully booked for ${scheduled_date} at ${scheduled_time}.`,
  type: 'success',
  appointment_id: newAppointment.id,
  action_status: 'pending',
});


// Notify officers of the selected office
try {
  let officers = [];

  if (useMongoose) {
    officers = await User.find({
      role: 'officer',
      officeId: office_id,
    }).select('_id fullName email staffId officeId');
  } else {
    const users = readData(
      path.join(DATA_DIR, 'users.json')
    );

    officers = users.filter(
      (u) =>
        u.role === 'officer' &&
        String(u.officeId || '') === String(office_id)
    );
  }

 officers.forEach((officer) => {
  createNotification({
    user_id: String(officer._id || officer.id),
    title: 'New Appointment',
    message: `New appointment ${booking_id} has been booked for ${scheduled_date} at ${scheduled_time}.`,
    type: 'info',
    appointment_id: newAppointment.id,
    action_status: 'pending',
  });
});

  console.log(
    `Officer notifications created: ${officers.length}`
  );

} catch (notificationError) {
  console.error(
    'OFFICER NOTIFICATION ERROR:',
    notificationError
  );
}

console.log(
  "========== APPOINTMENT SAVED =========="
);
    console.log("Appointment:", newAppointment);
    console.log("Total appointments:", appointments.length);
    console.log("File:", APPOINTMENTS_FILE);

    // Send Email
    // Send Email
    // Send Email
let profile;

if (useMongoose) {
  profile = await User.findById(user_id);
} else {
  profile = getUserById(user_id);
}

console.log("User ID:", user_id);
console.log("Profile:", profile);

// Get office details
const office = readData(
  path.join(DATA_DIR, 'offices.json')
).find(
  (o) => String(o.id) === String(office_id)
) || null;

// Get service details
const service = readData(
  SERVICES_FILE
).find(
  (s) => String(s.id) === String(service_id)
) || null;

console.log("Office:", office);
console.log("Service:", service);




// Send confirmation email
if (profile && profile.email) {

  console.log("📧 Sending confirmation email to:", profile.email);

  try {

    const { data, error } = await resend.emails.send({

      from: "DeepSlot <onboarding@resend.dev>",

      to: [profile.email],

      subject: "DeepSlot Appointment Confirmation",

      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: auto;
          padding: 20px;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
        ">

          <h2 style="color:#2563eb;">
            Appointment Confirmed
          </h2>

          <p>
            Dear ${profile.fullName || "Citizen"},
          </p>

          <p>
            Your DeepSlot appointment has been successfully confirmed.
          </p>

          <p>
            <strong>Booking ID:</strong>
          </p>

          <h1 style="
            letter-spacing:3px;
            color:#111827;
          ">
            ${booking_id}
          </h1>

          <p>
            <strong>Service:</strong>
            ${service?.name || "Property Registration"}
          </p>

          <p>
            <strong>Date:</strong>
            ${scheduled_date}
          </p>

          <p>
            <strong>Time:</strong>
            ${scheduled_time}
          </p>

          <p>
            <strong>Office:</strong>
            ${office?.name || "Sub-Registrar Office"}
          </p>

          <p>
            <strong>Address:</strong>
            ${office?.address || ""}
          </p>

          <hr>

          <h3>Appointment QR Code</h3>

          <p>
            Your QR code is attached to this email.
          </p>

          <p>
            Please open the attached PNG file and scan it during your visit.
          </p>

          <p>
            Please keep your Booking ID safe for future reference.
          </p>

          <hr>

          <p style="
            color:#6b7280;
            font-size:13px;
          ">
            This is an automated email from DeepSlot.
          </p>

        </div>
      `,

      attachments: [
        {
          filename: `DeepSlot-${booking_id}.png`,
          content: qr_base64
        }
      ]

    });

    if (error) {

      console.error("❌ Email sending failed:");
      console.error(error);

    } else {

      console.log("✅ Confirmation email sent successfully");
      console.log("Email ID:", data?.id);

    }

  } catch (emailError) {

    console.error("❌ Email sending failed:");
    console.error(emailError);

  }

} else {

  console.log("❌ User profile not found or email missing.");

}

res.json({
  id: newAppointment.id,
  booking_id,
  qr_code
});

} catch (err) {
  console.error(err);

  res.status(500).json({
    error: "Server error"
  });
}
});

// =====================================================
// CREATE NOTIFICATION HELPER
// =====================================================

function createNotification({
  user_id,
  title,
  message,
  type = 'info',
  appointment_id = null,
  action_status = null,
}) {
  try {
    // Read existing notifications
    const notifications = readData(
      NOTIFICATIONS_FILE
    );

    const notification = {
      id: Date.now().toString(),
      user_id,
      title,
      message,
      type,
      appointment_id,
      action_status,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    notifications.push(notification);

    writeData(
      NOTIFICATIONS_FILE,
      notifications
    );

    console.log(
      '🔔 Notification created:',
      notification
    );

    return notification;

  } catch (error) {
    console.error(
      'CREATE NOTIFICATION ERROR:',
      error
    );

    return null;
  }
}

// =====================================================
// NOTIFICATION ROUTES
// =====================================================

// Get notifications for logged-in user
app.get('/api/notifications', authMiddleware, (req, res) => {
  try {
    const notifications = readData(NOTIFICATIONS_FILE);

    const userNotifications = notifications
      .filter(
        (notification) =>
          String(notification.user_id) === String(req.user.id)
      )
      .sort(
        (a, b) =>
          new Date(b.created_at) - new Date(a.created_at)
      );

    res.json(userNotifications);
  } catch (error) {
    console.error('GET NOTIFICATIONS ERROR:', error);

    res.status(500).json({
      error: 'Failed to fetch notifications'
    });
  }
});


// Get unread notification count
app.get(
  '/api/notifications/unread-count',
  authMiddleware,
  (req, res) => {
    try {
      const notifications = readData(
        NOTIFICATIONS_FILE
      );

      const unreadCount = notifications.filter(
        (notification) =>
          String(notification.user_id) ===
            String(req.user.id) &&
          notification.is_read === false
      ).length;

      res.json({
        count: unreadCount
      });
    } catch (error) {
      console.error(
        'UNREAD NOTIFICATION COUNT ERROR:',
        error
      );

      res.status(500).json({
        error: 'Failed to fetch unread count'
      });
    }
  }
);


// Mark one notification as read
app.patch(
  '/api/notifications/:id/read',
  authMiddleware,
  (req, res) => {
    try {
      const notifications = readData(
        NOTIFICATIONS_FILE
      );

      const notificationIndex =
        notifications.findIndex(
          (notification) =>
            String(notification.id) ===
              String(req.params.id) &&
            String(notification.user_id) ===
              String(req.user.id)
        );

      if (notificationIndex === -1) {
        return res.status(404).json({
          error: 'Notification not found'
        });
      }

      notifications[notificationIndex].is_read = true;

      writeData(
        NOTIFICATIONS_FILE,
        notifications
      );

      res.json({
        success: true,
        notification: notifications[notificationIndex]
      });
    } catch (error) {
      console.error(
        'MARK NOTIFICATION READ ERROR:',
        error
      );

      res.status(500).json({
        error: 'Failed to mark notification as read'
      });
    }
  }
);


// Mark all notifications as read
app.patch(
  '/api/notifications/read-all',
  authMiddleware,
  (req, res) => {
    try {
      const notifications = readData(
        NOTIFICATIONS_FILE
      );

      notifications.forEach((notification) => {
        if (
          String(notification.user_id) ===
          String(req.user.id)
        ) {
          notification.is_read = true;
        }
      });

      writeData(
        NOTIFICATIONS_FILE,
        notifications
      );

      res.json({
        success: true
      });
    } catch (error) {
      console.error(
        'MARK ALL NOTIFICATIONS READ ERROR:',
        error
      );

      res.status(500).json({
        error: 'Failed to mark all notifications as read'
      });
    }
  }
);

// Accept / Reject appointment
app.patch(
  '/api/appointments/:id/status',
  authMiddleware,
  async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (req.user.role !== 'officer') {
      return res.status(403).json({
        error: 'Only officers can accept or reject appointments'
      });
    }

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({
        error: 'Invalid status'
      });
    }

    try {
      const appointments = readData(APPOINTMENTS_FILE);

      const appointmentIndex = appointments.findIndex(
        (appointment) =>
          String(appointment.id) === String(id)
      );

      if (appointmentIndex === -1) {
        return res.status(404).json({
          error: 'Appointment not found'
        });
      }

      const appointment =
        appointments[appointmentIndex];

      // Update appointment
      appointment.status = status;
      appointment.officer_id = req.user.id;
      appointment.updated_at =
        new Date().toISOString();

      appointments[appointmentIndex] = appointment;

      writeData(
        APPOINTMENTS_FILE,
        appointments
      );

      // Update officer's original notification
      const notifications =
        readData(NOTIFICATIONS_FILE);

      const notificationIndex =
        notifications.findIndex(
          (notification) =>
            String(notification.appointment_id) ===
              String(appointment.id) &&
            String(notification.user_id) ===
              String(req.user.id)
        );

      if (notificationIndex !== -1) {
        notifications[notificationIndex].action_status =
          status;

        notifications[notificationIndex].is_read =
          true;

        writeData(
          NOTIFICATIONS_FILE,
          notifications
        );
      }

      // Notify citizen
      createNotification({
        user_id: appointment.user_id,
        title:
          status === 'accepted'
            ? 'Appointment Accepted'
            : 'Appointment Rejected',

        message:
          status === 'accepted'
            ? `Your appointment ${appointment.booking_id} has been accepted by the officer.`
            : `Your appointment ${appointment.booking_id} has been rejected by the officer.`,

        type:
          status === 'accepted'
            ? 'success'
            : 'error',

        appointment_id: appointment.id
      });

      console.log(
        `Appointment ${appointment.booking_id} ${status} by officer ${req.user.id}`
      );

      return res.json({
        success: true,
        appointment
      });

    } catch (error) {
      console.error(
        'APPOINTMENT STATUS ERROR:',
        error
      );

      return res.status(500).json({
        error:
          'Failed to update appointment status'
      });
    }
  }
);

app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});