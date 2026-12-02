const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const DATA_DIR = path.join(__dirname, "../data");

const PAYMENTS_FILE = path.join(
  DATA_DIR,
  "payments.json"
);

const APPOINTMENTS_FILE = path.join(
  DATA_DIR,
  "appointments.json"
);

function readData(file) {
  try {
    if (!fs.existsSync(file)) {
      return [];
    }

    const data = fs.readFileSync(file, "utf8");

    if (!data.trim()) {
      return [];
    }

    return JSON.parse(data);
  } catch (error) {
    console.error("READ DATA ERROR:", error);
    return [];
  }
}

function writeData(file, data) {
  fs.writeFileSync(
    file,
    JSON.stringify(data, null, 2),
    "utf8"
  );
}


// ======================================================
// CREATE RAZORPAY ORDER
// ======================================================

router.post("/create-order", async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount",
      });
    }

    const options = {
      amount: Math.round(Number(amount) * 100),
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order =
      await razorpay.orders.create(options);

    res.json({
      success: true,
      order,
    });

  } catch (err) {

    console.error(
      "Razorpay Create Order Error:",
      err
    );

    res.status(500).json({
      success: false,
      message:
        "Unable to create Razorpay order",
    });
  }
});


// ======================================================
// VERIFY RAZORPAY PAYMENT
// ======================================================

router.post("/verify-payment", async (req, res) => {

  try {

    const {
      appointment_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      amount,
    } = req.body;


    // --------------------------------------------
    // Validate request
    // --------------------------------------------

    if (
      !appointment_id ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {

      return res.status(400).json({
        success: false,
        message:
          "Payment verification data is incomplete",
      });

    }


    // --------------------------------------------
    // Verify Razorpay signature
    // --------------------------------------------

    const generatedSignature =
      crypto
        .createHmac(
          "sha256",
          process.env.RAZORPAY_KEY_SECRET
        )
        .update(
          `${razorpay_order_id}|${razorpay_payment_id}`
        )
        .digest("hex");


    if (
      generatedSignature !==
      razorpay_signature
    ) {

      return res.status(400).json({
        success: false,
        message:
          "Invalid Razorpay payment signature",
      });

    }


    // --------------------------------------------
    // Find appointment
    // --------------------------------------------

    const appointments =
      readData(APPOINTMENTS_FILE);

    const appointmentIndex =
      appointments.findIndex(
        (appointment) =>
          String(appointment.id) ===
          String(appointment_id)
      );


    if (appointmentIndex === -1) {

      return res.status(404).json({
        success: false,
        message:
          "Appointment not found",
      });

    }


    const appointment =
      appointments[appointmentIndex];


    // --------------------------------------------
    // Prevent duplicate payment
    // --------------------------------------------

    const payments =
      readData(PAYMENTS_FILE);

    const existingPayment =
      payments.find(
        (payment) =>
          String(
            payment.razorpay_payment_id
          ) ===
          String(razorpay_payment_id)
      );


    if (existingPayment) {

      return res.json({
        success: true,
        message:
          "Payment already verified",
        payment:
          existingPayment,
      });

    }


    // --------------------------------------------
    // Create payment record
    // --------------------------------------------

    const payment = {

      id: `PAY-${Date.now()}`,

      appointment_id:
        String(appointment.id),

      user_id:
        String(appointment.user_id),

      office_id:
        String(appointment.office_id),

      amount:
        Number(amount || 0),

      currency: "INR",

      razorpay_order_id:
        razorpay_order_id,

      razorpay_payment_id:
        razorpay_payment_id,

      razorpay_signature:
        razorpay_signature,

      status: "completed",

      paid_at:
        new Date().toISOString(),

      created_at:
        new Date().toISOString(),
    };


    payments.push(payment);

    writeData(
      PAYMENTS_FILE,
      payments
    );


    // --------------------------------------------
    // Update appointment
    // --------------------------------------------

    appointment.status =
      "under_verification";

    appointment.payment_status =
      "completed";

    appointment.payment_id =
      String(payment.id);

    appointment.razorpay_payment_id =
      String(razorpay_payment_id);

    appointment.paid_amount =
      Number(amount || 0);

    appointment.paid_at =
      payment.paid_at;

    appointment.updated_at =
      new Date().toISOString();


    appointments[appointmentIndex] =
      appointment;


    writeData(
      APPOINTMENTS_FILE,
      appointments
    );


    // --------------------------------------------
    // Response
    // --------------------------------------------

    return res.json({

      success: true,

      message:
        "Payment verified successfully",

      payment,

      appointment,

    });


  } catch (error) {

    console.error(
      "PAYMENT VERIFICATION ERROR:",
      error
    );

    return res.status(500).json({

      success: false,

      message:
        "Failed to verify payment",

    });

  }

});


module.exports = router;