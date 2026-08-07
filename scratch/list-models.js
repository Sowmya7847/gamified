const https = require('https');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      if (json.models) {
        console.log('Available models:');
        json.models.forEach(m => {
          console.log(`- ${m.name} (${m.displayName})`);
        });
      } else {
        console.log('No models listed in response:', json);
      }
    } catch (e) {
      console.log('Error parsing response:', e.message, data);
    }
  });
}).on('error', (err) => {
  console.log('Error fetching models:', err.message);
});
