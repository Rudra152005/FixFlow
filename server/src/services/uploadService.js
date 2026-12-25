import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import ApiError from '../utils/ApiError.js';

export const uploadBufferToCloudinary = (buffer, folder = 'fixflow/issues') => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Image upload service (Cloudinary) is not configured. Submit without an image or configure CLOUDINARY_* keys in server/.env.'
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) {
          return reject(new ApiError(502, `Cloudinary upload failed: ${error.message}`));
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

export const uploadFilesToCloudinary = async (files = [], folder = 'fixflow/issues') => {
  if (!files || files.length === 0) return [];
  const uploads = files.map((file) => uploadBufferToCloudinary(file.buffer, folder));
  return Promise.all(uploads);
};
