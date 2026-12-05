# Support Queue

**Original portfolio demonstration. This repository, application, defect report, and all included records are fictional and synthetic. It is not client work and has not been used in production.**

Support Queue is a local-only support ticket dashboard used to demonstrate a controlled bug-fix progression. This initial commit intentionally includes five reproducible defects that will be repaired on `main`.

Run locally with Node.js 24 or 26 and npm:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The route handlers use in-memory synthetic fixtures and reset when the server restarts.

Intentionally broken baseline: stale search results, duplicate updates after rapid activation, date-only timezone shift, destructive refresh failure without retry, and a desktop table that overflows mobile.
