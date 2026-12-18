const cloudinary = require('cloudinary').v2;

// 1. Configure Cloudinary
cloudinary.config({
  cloud_name: 'xmzz1n84', // ← replace this (already using provided credentials)
  api_key: '172982511268337', // ← replace this
  api_secret: 'AJVK6Wrwo953oCwMzCctsfqWJ84', // ← replace this
});

async function runCloudinary() {
  try {
    // 2. Upload an image
    console.log('Uploading sample image...');
    const uploadResult = await cloudinary.uploader.upload(
      'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
      { public_id: 'sample_uploaded_image' }
    );
    console.log('Upload successful!');
    console.log('Secure URL:', uploadResult.secure_url);
    console.log('Public ID:', uploadResult.public_id);

    // 3. Get image details
    // We can get these details directly from the upload result
    console.log('\nImage Details:');
    console.log('Width:', uploadResult.width);
    console.log('Height:', uploadResult.height);
    console.log('Format:', uploadResult.format);
    console.log('Size (bytes):', uploadResult.bytes);

    // 4. Transform the image
    // Generating a URL with f_auto (automatically chooses the best image format for the browser) 
    // and q_auto (automatically optimizes the image quality to reduce file size without visible degradation)
    const transformedUrl = cloudinary.url(uploadResult.public_id, {
      fetch_format: 'auto',
      quality: 'auto'
    });

    console.log('\nDone! Click link below to see optimized version of the image. Check the size and the format.');
    console.log(transformedUrl);

  } catch (error) {
    console.error('Error during Cloudinary integration:', error);
  }
}

runCloudinary();
