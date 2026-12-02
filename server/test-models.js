require("dotenv").config();

const fetch = require("node-fetch");

async function listModels() {
  const key = process.env.GEMINI_API_KEY;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1/models?key=${key}`
  );

  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

listModels();