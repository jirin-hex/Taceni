import { API_BASE_URL } from './config.js';

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

const FRIENDLY = {
  400: 'The request was not accepted. Check what you entered and try again.',
  401: 'You are not signed in, or your session has expired.',
  403: 'You are not allowed to do that.',
  404: 'That item could not be found. It may have been deleted.',
  413: 'The upload is too large. Each file can be up to 25 MB.',
  429: 'Too many requests. Wait a moment and try again.',
  500: 'Something went wrong on the server. Please try again shortly.'
};
function errorText(status, data) {
  const server = data && (typeof data.message === 'string' ? data.message : typeof data.error === 'string' ? data.error : '');
  if (status === 413) return FRIENDLY[413];
  return server || FRIENDLY[status] || (status >= 500 ? FRIENDLY[500] : `Request failed (${status}).`);
}

async function request(path, opts = {}) {
  let res;
  try { res = await fetch(API_BASE_URL + path, opts); }
  catch (_) { throw new ApiError('Could not reach the server. Check your connection and try again.', 0); }
  let data = null;
  try { data = await res.json(); } catch (_) { /* empty or non-JSON body */ }
  if (!res.ok) throw new ApiError(errorText(res.status, data), res.status);
  return data;
}

// The backend response shapes were not inspected, so these helpers accept the
// common variants (array / {messages} / {data}; _id or id; isRead or read; ...).
const absUrl = (u) => (!u ? '' : /^(https?:|blob:|data:)/.test(u) ? u : API_BASE_URL + (u.startsWith('/') ? '' : '/') + u.replace(/\\/g, '/'));
const AUDIO_EXT = /^(mp3|mpeg|mpga|m4a|wav)$/i;
const VIDEO_EXT = /^(mp4|mov|m4v|webm)$/i;
const IMAGE_EXT = /^(jpe?g|png|gif|webp)$/i;
const extOf = (s = '') => (String(s).split('?')[0].match(/\.([a-z0-9]+)$/i) || [])[1] || '';
/**
 * Cloudinary stores audio under resource type "video", so resourceType is only a last resort.
 * Order: MIME type -> format / filename / URL extension -> resource type.
 */
export function classify({ mimetype = '', format = '', name = '', url = '', resourceType = '' } = {}) {
  const mime = String(mimetype).toLowerCase();
  const exts = [format, extOf(name), extOf(url)].map((e) => String(e).replace(/^\./, '').toLowerCase()).filter(Boolean);
  if (mime.startsWith('audio/')) return 'audio';
  if (exts.some((e) => AUDIO_EXT.test(e))) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('image/')) return 'image';
  if (mime.includes('pdf') || exts.includes('pdf')) return 'pdf';
  if (exts.some((e) => VIDEO_EXT.test(e))) return 'video';
  if (exts.some((e) => IMAGE_EXT.test(e))) return 'image';
  const rt = String(resourceType).toLowerCase();
  return rt === 'image' ? 'image' : rt === 'video' ? 'video' : 'file';
}
function media(a) {
  if (typeof a === 'string') a = { url: a };
  const url = absUrl(a.url || a.secure_url || a.path || a.location || a.src || '');
  const name = a.originalName || a.originalname || a.filename || a.name || decodeURIComponent((url.split('?')[0].split('/').pop()) || 'attachment');
  const mimetype = a.mimetype || a.mimeType || a.type || '';
  const resourceType = a.resourceType || a.resource_type || '';
  return { url, name, type: mimetype || resourceType, size: a.size ?? a.bytes, kind: classify({ mimetype, format: a.format, name, url, resourceType }) };
}
export function normalise(m = {}) {
  const read = m.isRead ?? m.read ?? m.is_read ?? m.seen;
  const att = m.attachments || m.media || m.files || [];
  return {
    id: m._id || m.id, content: m.content || '', createdAt: m.createdAt,
    read: typeof read === 'boolean' ? read : undefined,
    attachments: (Array.isArray(att) ? att : []).map(media)
  };
}
const unwrap = (d) => (d && typeof d === 'object' && !Array.isArray(d) ? (d.data && typeof d.data === 'object' ? d.data : (d.message && typeof d.message === 'object' ? d.message : d)) : d);
const listOf = (d) => (Array.isArray(d) ? d : d?.messages || d?.data?.messages || d?.data || []);
const json = { credentials: 'include' };

export const api = {
  async submit(content, files) {
    const fd = new FormData(); // Content-Type is set by the browser (multipart boundary)
    fd.append('content', content);
    files.forEach((f) => fd.append('attachments', f));
    const d = await request('/api/messages', { method: 'POST', body: fd });
    const root = unwrap(d) || {};
    return { createdAt: root.createdAt || d?.createdAt || root.message?.createdAt };
  },
  login: (username, password) => request('/api/auth/login', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }),
  logout: () => request('/api/auth/logout', { method: 'POST', credentials: 'include' }),
  list: async () => listOf(await request('/api/admin/messages', { method: 'GET', ...json })).map(normalise),
  get: async (id) => normalise(unwrap(await request(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'GET', ...json }))),
  remove: (id) => request(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE', ...json })
};
