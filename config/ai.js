/**
 * Reusable Gemini Model Configuration
 * Exports a single configured GoogleGenerativeAI model instance.
 */

const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

if (!process.env.GEMINI_API_KEY) {
  throw new Error("CRITICAL: GEMINI_API_KEY is not defined in the environment variables (.env).");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: process.env.AI_MODEL || "gemini-1.5-flash"
});

module.exports = model;
