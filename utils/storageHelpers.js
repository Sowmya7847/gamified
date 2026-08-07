/**
 * Storage Helper Utilities
 * Manages uploading buffered evidence files to Firebase Storage and generating secure URLs.
 * Includes fallback logic in case Storage has not been enabled in the console yet.
 */

const { bucket } = require('../config/firebase');

/**
 * Upload a file buffer to Firebase Storage.
 * @param {Buffer} buffer - File data buffer.
 * @param {string} destination - Path inside the storage bucket.
 * @param {string} mimeType - File MIME type.
 * @returns {Promise<string>} Secure download URL or placeholder fallback.
 */
const uploadFileToStorage = async (buffer, destination, mimeType) => {
  if (!buffer || !destination) {
    throw new Error('Missing required arguments for file upload.');
  }

  try {
    const fileRef = bucket.file(destination);

    // Attempt to upload buffer
    await fileRef.save(buffer, {
      metadata: {
        contentType: mimeType
      }
    });

    // Generate a secure signed URL
    const [url] = await fileRef.getSignedUrl({
      action: 'read',
      expires: '01-01-2050'
    });

    return url;
  } catch (error) {
    console.error('Firebase Storage upload failed:', error.message);
    
    // Check if error is due to non-existent bucket
    if (error.message.includes('bucket does not exist') || error.code === 404) {
      console.warn('\n========================================================================');
      console.warn('CRITICAL ALERT: Firebase Cloud Storage is not enabled/initialized yet.');
      console.warn('Please open Firebase Console -> Build -> Storage -> Click "Get Started"');
      console.warn('to allocate the default bucket for your project.');
      console.warn('========================================================================\n');

      // Return placeholder image URL to allow testing workflows without crash failures
      return 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&auto=format&fit=crop&q=60';
    }
    
    throw error;
  }
};

module.exports = {
  uploadFileToStorage
};
