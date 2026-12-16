# OlympIQ — Student Examination System

## Requirements
- Install Node.js LTS (npm is included).
- This app is intended to run on one computer/local network with the Node server running.

## Start
1. Extract the ZIP.
2. Put your question-bank workbook at `server/data/questions.xlsx` (a sample workbook is included).
3. Open the project folder in VS Code.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open the Vite localhost URL printed in the terminal (usually http://localhost:5173).

Students choose their class and subject on the public landing page, then sign in or register before entering the exam.
Use the Dark/Light button in the header to change the theme; the choice is saved for future visits.

## Excel question-bank format
The first worksheet must have these exact headings:
`Class | Subject | Question | Option A | Option B | Option C | Option D | Answer | Marks`

- Optional `Explanation` column: add an `Explanation` column to display custom feedback per question in the post-exam answer review (when omitted, a default explanation showing the correct option is displayed).
- Optional `Chapter` column: add a `Chapter` column to include chapter-wise performance breakdowns in Performance Analysis (when omitted, chapter performance is not shown).
- Optional subscription/test metadata columns: `Olympiad`, `TestId`, `TestName`, `AccessType` (`free` or `premium`), `Duration` (minutes), and `Published` (`published` or `draft`). Admin overrides in **Admin Subscriptions** take precedence once configured.

- Class: a number from 1 to 12. Starter questions in `server/data/questions.xlsx` are automatically imported into `olympiabee.db` once at initialization; after startup, manage the full Question Bank from **Admin Console → Question Bank**.
- Answer: A, B, C, or D (or comma-separated letters for `multi_mcq`).
- Marks & Negative Marks: Marks defaults to `1`; Negative Marks defaults to `0`.
- Full Bulk Import Template Columns (`Admin Console → Question Bank → Bulk Import → Download Sample Excel Template`):
  `Class | Olympiad | Subject | Chapter | Topic | Question Type | Question | Option A | Option B | Option C | Option D | Correct Answer | Explanation | Difficulty Level | Marks | Negative Marks | Image URL | Diagram URL | Source or Author | Publication Status`

## Results & Performance Thresholds
Every submitted attempt is appended to `server/data/results.xlsx`, one row per exam attempt, including `Class`, `Points` earned, `TotalPoints` available, `Wrong`, `Unattempted`, `PerformanceLabel`, and `TimeTaken`. The student dashboard shows cumulative points by subject for the selected class. User accounts are stored in `server/data/users.json`. Passwords are stored as salted scrypt hashes, not plain text.

Performance label cutoffs (`Excellent`, `Very Good`, `Good`, `Keep Practicing`, `Needs More Practice`) and the exam name template are stored in `server/data/performance-config.json` and can be updated anytime via the **Admin Settings** link in the portal footer (optionally protected by setting `ADMIN_KEY` in the server environment) or by editing `server/data/performance-config.json` directly. Setting `ADMIN_KEY` is also required to download workbooks via `/api/admin/download/:filename` (`x-admin-key` header or `?adminKey=`).

## Mobile OTP login
Students can register with a 10-digit mobile number and then log in using **Mobile OTP**.
Without an SMS provider, the app runs in development mode and shows the generated OTP on screen.

To send real SMS messages through Twilio, set these environment variables before starting the server:

```text
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_FROM_NUMBER=+1...
```

## Account activity
Registration details and successful login events are also recorded in `server/data/accounts.xlsx`, in the `Registrations` and `LoginHistory` sheets. The workbook contains student ID, name, email, and timestamps; passwords and password hashes are never exported. Existing accounts are added when the server starts, but their registration timestamp is left blank if it was not previously recorded.

## Render file persistence
Render's default service filesystem is ephemeral, so changes to `olympiabee.db`, `accounts.xlsx`, `users.json`, `results.xlsx`, `attempt-reviews.json`, `bookmarks.json`, and `performance-config.json` can disappear after a restart or redeploy. To keep them, attach a Persistent Disk to the web service with mount path `/var/data` and set the service environment variable `DATA_DIR=/var/data`. On first startup, files that are missing on the disk are copied from `server/data`; after that, the disk files are used and are not overwritten. The workbook filename must be `accounts.xlsx` (not `accounts.xlsz`).

## Subscriptions, Razorpay Payments & Admin Control
OlympIQ uses an embedded relational SQLite database (`olympiabee.db`, powered by Node's built-in `node:sqlite`) stored under `DATA_DIR` with foreign keys, constraints, and migration tracking (`schema_migrations`) for:
- `users`, `subscription_plans`, `user_subscriptions`, `payments`, `webhook_events`, `test_access`, and `subscription_audit_logs`.

### Required Environment Variables
```text
ADMIN_KEY=<strong-admin-passcode>
RAZORPAY_KEY_ID=<rzp_test_or_live_key_id>
RAZORPAY_KEY_SECRET=<rzp_test_or_live_key_secret>
RAZORPAY_WEBHOOK_SECRET=<razorpay_webhook_signing_secret>
```
- `ADMIN_KEY` is strictly enforced (`403` fail-closed if missing or incorrect) for **Admin Subscriptions** (`/api/admin/plans*`, `/api/admin/test-access/*`, `/api/admin/subscribers`, `/api/admin/payments`, `/api/admin/audit-logs`, `/api/admin/subscriptions/grant`, `/api/admin/subscriptions/:id/revoke`).
- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` must NEVER be placed in frontend code; only the public `keyId` is returned dynamically via `/api/plans` and `/api/payments/create-order`.

### Razorpay Setup Steps
1. Sign in to the Razorpay Dashboard (**Test Mode** for sandbox verification, **Live Mode** after KYC approval).
2. Under **Account & Settings → API Keys**, generate a Key ID (`RAZORPAY_KEY_ID`) and Key Secret (`RAZORPAY_KEY_SECRET`).
3. Under **Account & Settings → Webhooks**, add webhook URL `https://<your-api-domain>/api/payments/webhook` with secret `RAZORPAY_WEBHOOK_SECRET` and subscribe to `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed`.
4. All plan prices and order amounts are computed strictly on the server; subscriptions activate only after HMAC-SHA256 verification and Razorpay API confirmation (`status === 'captured'`) or verified webhook delivery.

### Future Android Play Store Billing
When packaging OlympIQ as a Google Play Android app, integrate **Google Play Billing** (server-side purchase token validation via the Google Play Developer API `purchases.subscriptionsv2.get` / RTDN webhook) before activating or renewing `user_subscriptions` for Android purchases.

## Admin Console, RBAC & Question Bank
Click **Admin Console** in the footer to open the dedicated Admin Portal backed by SQLite tables (`admin_roles`, `admin_accounts`, `classes`, `olympiad_categories`, `subjects`, `class_subject_assignments`, `chapters`, `questions`, `mock_tests`, `test_questions`, `exam_attempts`, `exam_answers`, `results`).
- Authenticate with `ADMIN_KEY` (`super_admin`) or a role-based Admin account (`super_admin`, `content_manager`, `test_coordinator`).
- Every Admin endpoint enforces `requireAdminAuth(permission)` on the server; students and guests cannot access Admin APIs or unreleased questions/answers.
- Historical exam attempts snapshot questions and shuffled options inside `exam_attempts`, preserving grading integrity even when questions are later edited or removed.
