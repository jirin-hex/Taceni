// Attachment rules. These mirror the backend Multer configuration exactly:
// image/jpeg, image/png, video/mp4, video/quicktime, application/pdf, audio/mpeg.
export const ACCEPTED_MIMES = ['image/jpeg', 'image/png', 'video/mp4', 'video/quicktime', 'application/pdf', 'audio/mpeg'];
export const ACCEPT_ATTR = ACCEPTED_MIMES.join(',');
export const MAX_FILES = 5;
export const MAX_SIZE = 25 * 1024 * 1024;

const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
/** Returns an error string, or '' when the file is acceptable. */
export function checkFile(f) {
  if (!ACCEPTED_MIMES.includes(f.type)) return `“${f.name}” isn’t supported. Use JPEG, PNG, MP4, MOV, PDF or MP3 files.`;
  if (f.size > MAX_SIZE) return `“${f.name}” is ${mb(f.size)}. Each file can be up to 25 MB.`;
  return '';
}
export const kindFromMime = (t = '') => (t.startsWith('image/') ? 'image' : t.startsWith('video/') ? 'video' : t.startsWith('audio/') ? 'audio' : t === 'application/pdf' ? 'pdf' : 'file');
