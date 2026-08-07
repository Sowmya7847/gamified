require('dotenv').config();
const aiService = require('./services/aiService');

async function testGemini() {
  try {
    console.log('Testing Gemini API Connection...');
    const result = await aiService.explainConcept({
      concept: 'Photosynthesis',
      class: '10',
      subject: 'Science',
      userId: 'test-user-id'
    });
    
    if (result && result.length > 50) {
      console.log('Successfully received response from Gemini API! Length: ' + result.length + ' chars');
      process.exit(0);
    } else {
      console.error('Gemini returned an unexpectedly short or empty response:', result);
      process.exit(1);
    }
  } catch (error) {
    console.error('Gemini API Test Failed:', error);
    process.exit(1);
  }
}

testGemini();
