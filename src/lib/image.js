const CLOUDINARY_UPLOAD = "res.cloudinary.com/";

/**
 * Cloudinary URL resized for display: modern format, auto quality, never
 * upscaled. Other URLs (pasted links) are returned unchanged.
 */
export function imageUrl(url, width) {
  if (!isCloudinaryUrl(url)) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

export function isCloudinaryUrl(url) {
  return Boolean(url) && url.includes(CLOUDINARY_UPLOAD) && url.includes("/image/upload/");
}

/** Square JPG at the size Grab Merchant asks for, padded on white (Cloudinary does the work). */
export function grabImageUrl(url) {
  return url.replace("/image/upload/", "/image/upload/c_pad,b_white,w_750,h_750,f_jpg,q_85/");
}
