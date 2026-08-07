const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function testModels() {
  const models = ['gemini-2.0-flash', 'gemini-3.5-flash', 'gemini-3.6-flash'];
  
  for (const m of models) {
    try {
      console.log(`Testing model: ${m}...`);
      const model = genAI.getGenerativeModel({ model: m });
      const result = await model.generateContent("Say hello!");
      console.log(`✔ SUCCESS with model: ${m} - Response:`, result.response.text());
      return;
    } catch (err) {
      console.log(`❌ FAILED with model: ${m} - Error:`, err.message);
    }
  }
}

testModels();
