# Privacy and security notes

## Synthetic data

- All organizations, names, ticket identifiers, subjects, dates, and notes are fictional fixtures written for this demonstration.
- No real personal information, email addresses, customer data, or production records are included.
- The HTML-like and formula-like fixture is harmless text. React renders it as text; tests confirm it does not create an image or script element.
- All edits are stored in local in-memory state and reset when the server restarts.

## Network and credentials

- The application calls only its same-origin local `/api/tickets` route.
- No hosted API, analytics, account, database, API key, token, `.env` secret, private key, or credential is required or included.
- Styling uses local CSS and system font fallbacks; there are no remote font or stylesheet requests.
- Deterministic error cases and response gates are local fixture controls and do not contact external systems.

## Dependency checks

The initial-build verification ran both `npm audit --omit=dev` and full `npm audit`; each reported **zero vulnerabilities** with the committed lockfile. The lockfile pins the resolved dependency tree. Run those commands again when dependencies change; this statement is limited to the recorded audit result and is not a security certification.

## Scope limits

This repository does not implement real authentication or authorization and is not intended as a deployed support system. No security certification, penetration test, production use, or client engagement is claimed. Browser evidence is captured from synthetic local records and contains no user profile or unrelated browser content.
