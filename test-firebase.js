const admin = require('./config/firebase').admin;
const db = require('./config/firebase').db;

async function testFirebase() {
  try {
    console.log('Testing Admin SDK Auth...');
    const collections = await db.listCollections();
    console.log('Successfully connected to Firestore! Found ' + collections.length + ' collections.');
    
    console.log('Testing Write operation...');
    const testDoc = db.collection('_system_tests').doc('connection_test');
    await testDoc.set({ timestamp: admin.firestore.FieldValue.serverTimestamp(), status: 'OK' });
    console.log('Successfully wrote to Firestore!');
    
    process.exit(0);
  } catch (error) {
    console.error('Firebase Test Failed:', error);
    process.exit(1);
  }
}

testFirebase();
