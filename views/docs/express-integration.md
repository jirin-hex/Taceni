# Express integration

No backend changes are required beyond serving the frontend's static files.

## Static files (`app.js`)

With the frontend at `Taceni/taceni-frontend/`:

```js
const path = require('path');
app.use(express.static(path.join(__dirname, 'taceni-frontend', 'public')));
```

Put it near the top, before any 404 handler and before or after the `/api` routers (it only answers for files that exist, such as `/`, `/admin/login.html` and `/js/...`). Do not add a catch-all `app.get('*')` route.

If you use `helmet` or another Content-Security-Policy, allow: `fonts.googleapis.com` (styles), `fonts.gstatic.com` (fonts), your Cloudinary host (`img-src`, `media-src`) and `blob:` / `data:` (`img-src`).
