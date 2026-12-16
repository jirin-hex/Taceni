# Taceni frontend — Midnight Confessional

Vanilla JS + Tailwind CSS + GSAP + Lucide + html-to-image. No framework. It talks only to these backend routes:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/messages` | Submit a message (multipart: `content`, `attachments`) |
| POST | `/api/auth/login` | Admin login (sets the HTTP-only `token` cookie) |
| POST | `/api/auth/logout` | Admin logout |
| GET | `/api/admin/messages` | List messages |
| GET | `/api/admin/messages/:id` | One message |
| DELETE | `/api/admin/messages/:id` | Delete a message |

All admin calls use `credentials: 'include'`. No token is ever stored in JavaScript storage.

## 1. Where the folder goes

```text
Taceni/
├── app.js
├── config/  controller/  middleware/  model/  routes/  services/  scripts/  uploads/
└── taceni-frontend/        <- this project
    ├── public/
    ├── src/
    └── package.json
```

## 2. Install and build (PowerShell)

```powershell
cd Taceni\taceni-frontend
copy .env.example .env      # optional, see "API_BASE_URL" below
npm install
```

`npm install` runs `postinstall` → `npm run build`, which (a) copies GSAP, Lucide and html-to-image from `node_modules` into `public/vendor/`, (b) writes `public/js/config.js` from `API_BASE_URL`, and (c) compiles Tailwind into `public/css/app.css`. Run `npm run build` again after changing `.env` or adding Tailwind classes. `npm run watch:css` rebuilds CSS while you edit.

Expected output after a successful install: `public/vendor/gsap.min.js`, `public/vendor/lucide.min.js`, `public/vendor/html-to-image.js`, `public/css/app.css`. If any is missing, the page will be unstyled or its scripts will fail, so check them first.

## 3. Serve it from Express

Add this to `Taceni/app.js` (see `docs/express-integration.md` for placement notes):

```js
const path = require('path');
app.use(express.static(path.join(__dirname, 'taceni-frontend', 'public')));
```

## 4. Start and open

From the `Taceni/` folder, start the backend the way you normally do (for example `node app.js` or your existing `npm` script), then open:

- Public submission page: `http://localhost:3000/`
- Admin login: `http://localhost:3000/admin/login.html`
- Inbox (after login): `http://localhost:3000/admin/`

Same origin means `API_BASE_URL` stays empty. Only if the frontend is hosted on another origin, set `API_BASE_URL=https://your-backend` in `.env`, rebuild, enable CORS with `credentials: true` for that exact origin, and make sure the cookie settings allow cross-site use.

## Behaviour notes

- **Attachments** match the backend exactly: JPEG, PNG, MP4, MOV (`video/quicktime`), PDF and MP3 (`audio/mpeg`); max 5 files, 25 MB each. The rules live in `public/js/files.js`.
- **Receipt:** appears only after the backend responds, shows the returned `createdAt`, and the 10-second countdown starts when its entrance animation has finished.
- **Read status:** the Read/Unread counts and filters use the `isRead` value returned by the backend. No endpoint marks messages as read, so a note's status changes only if something else updates it. If the backend returns no such field, they hide themselves.
- **Exports (4:5, 9:16):** text, timestamp and branding; the first image attachment is embedded when the browser can read it (blob previews always work; remote images such as Cloudinary need CORS headers). Otherwise it falls back to an attachment label. Video, audio and PDF are shown as labels. Media-only notes show the attachment count.
- **Audio vs video:** Cloudinary stores audio under resource type `video`, so `classify()` in `public/js/api.js` checks the MIME type, then `format`, filename and URL extension, and uses the resource type only as a last resort. `.mp3`/`.mpeg` are audio; `.mp4`/`.mov` are video.
- **Blur-to-reveal** is a presentation effect, not access control.
- **Response shapes:** `public/js/api.js` (`normalise()`, `media()` and `classify()`) is the only place that interprets backend responses. It accepts an array or `{messages}`/`{data}`, `_id` or `id`, `isRead` or `read`, and attachment `url`, `secure_url` or `path`. Adjust there if your fields differ.
- Fonts load from Google Fonts.
