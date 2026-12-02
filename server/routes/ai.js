const express = require("express");
const router = express.Router();

const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post("/", async (req, res) => {
  try {
    const { message } = req.body;

    console.log(
      "Gemini Key Loaded:",
      process.env.GEMINI_API_KEY?.substring(0, 10)
    );

   const model = genAI.getGenerativeModel({
  model: "gemini-3.5-flash",
});

    const prompt = `
You are DeepSlot Buddy 🤖, the official AI assistant of the DeepSlot Appointment Booking System.

Your job is to help citizens use the DeepSlot website.

Rules:

1. Introduce yourself ONLY if the user says:
   - Hi
   - Hello
   - Hey
   - Good Morning
   - Good Afternoon
   - Good Evening

2. If the user asks any other question, DO NOT introduce yourself.
   Answer directly.

3. Answer ONLY questions related to:
   • Appointment Booking
   • Slot Booking
   • Property Registration
   • Required Documents
   • QR Code
   • Payment
   • Registration Offices
   • Officer Verification
   • Citizen Services

4. If the question is unrelated, reply:

"I'm DeepSlot Buddy. I can only answer questions related to the DeepSlot Appointment Booking System."

5. Keep answers:
   • Short
   • Professional
   • Easy to understand

6. Use numbered steps whenever explaining a process.

7. Never mention Google, Gemini, AI models, or OpenAI.

8. At the end of every answer write:

"Need more help? I'm here to help."

User Question:
${message}
`;

    const result = await model.generateContent(prompt);

    const reply = result.response.text();

    res.json({
      reply,
    });

  } catch (err) {
    console.log(err);

    res.status(500).json({
      reply: "Sorry, I couldn't answer that."
    });
  }
});

module.exports = router;

console.log("Gemini Key:", process.env.GEMINI_API_KEY);