const admin = require('firebase-admin');
const path = require('path');

const serviceAccountPath = path.join(__dirname, '../firebase/serviceAccountKey.json');
const serviceAccount = require(serviceAccountPath);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

async function checkBuckets() {
  const buckets = ['sjglp-2805c.appspot.com', 'sjglp-2805c.firebasestorage.app', 'sjglp-2805c'];
  
  for (const b of buckets) {
    try {
      console.log(`Testing bucket: ${b}...`);
      const bucket = admin.storage().bucket(b);
      const file = bucket.file('test_check.txt');
      await file.save('test connection', { contentType: 'text/plain' });
      console.log(`✔ SUCCESS: Bucket ${b} exists and is writable.`);
      await file.delete();
      return;
    } catch (err) {
      console.log(`❌ FAILED: Bucket ${b} - ${err.message}`);
    }
  }
}

checkBuckets();
