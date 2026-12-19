/**
 * SkillVerse AI — Cloudinary Upload Service (Phase 2)
 *
 * Direct unsigned upload to Cloudinary from the browser using a preset.
 * Keeps private API credentials server-side; only the public cloud name
 * and unsigned upload preset are exposed to the browser.
 */

import { env } from '../config/env';

const CLOUDINARY_BASE = `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/upload`;

export const uploadImage = async (file) => {
  if (!file || !(file instanceof File)) {
    throw new Error('No file provided for Cloudinary upload');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', env.cloudinary.uploadPreset);

  const response = await fetch(CLOUDINARY_BASE, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`Cloudinary upload failed (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height,
    format: data.format,
    bytes: data.bytes,
  };
};

export default { uploadImage };
