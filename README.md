# Academics SODM

An internal record platform for the School of Digital Marketing — one place for
everything the department needs to keep track of, and one click to get it out as
a spreadsheet when annual or accreditation paperwork is due.

Faculty enter records as things happen. The HOD sees all of it, approves what
feeds reporting, and controls who can see what.

## What it tracks

| Module | What it holds |
| --- | --- |
| **Events** | Departmental, campus and external events — dates, venue, faculty and guest organisers, HOD approval |
| **Student achievements** | Participation, wins and certificates, linked to an event or a named external competition |
| **Faculty achievements** | Publications, awards, certifications and training attended |
| **Batches & students** | Cohorts and their rosters, plus a student profile page pulling every module together |
| **Mentorship** | Mentor–mentee pairings with a chronological meeting log |
| **Session plan vs class delivery** | Planned sessions against what was actually delivered, with variance |
| **Student special care & needs** | Sensitive welfare records and follow-ups — **restricted access** |
| **Placements & internships** | Company, role, package and offer status per student |
| **Alumni** | Where graduated students went next |
| **Timetable** | A weekly schedule per faculty member |
| **Reports & export** | Department totals and a formatted `.xlsx` export per module |
| **Monthly report** | Each school's month: delivery percentages, student and faculty counts, per-faculty productivity and the narrative blocks |
| **Director's Presentation** | The campus-wide monthly deck, built from those submissions and exported as a 22-slide PowerPoint |

Attachments (certificates, event photos, session plan PDFs) can be added to any
record, and every file is **backed up to Google Drive** automatically.

## Who can see what

There are three roles — **Faculty**, **HOD/Admin** and **Director** — plus one
independent flag, **special care access**, so a faculty counsellor can be
trusted with welfare records without being made an admin.

A Dean/HOD is an HOD/Admin with a school attached; that school is the one whose
monthly report they file. The Director is campus-wide and deliberately **not** a
superset of HOD/Admin: they see every school's figures and nobody's welfare
records, and they cannot manage users.

| | Faculty | Faculty + special care | HOD / Admin | Director |
| --- | --- | --- | --- | --- |
| Events, student & faculty achievements | View all; edit own | same | Everything, plus approve/reject | No access |
| Batches, students, placements, alumni, timetable | View and edit | same | Everything, plus delete | No access |
| Mentorship | Own mentees only | same | Whole department; assigns mentors | No access |
| Session plan & delivery | Own subjects only | same | Any subject | No access |
| **Special care** | **No access** | Full access | Full access | **No access** |
| Users & access, Excel export | No access | No access | Full access | No access |
| Monthly report | No access | No access | Their own school | Read-only, every school |
| Director's Presentation & PowerPoint export | No access | No access | No access | Full access |

Permission is enforced in every server action before the database is touched.
Hidden menu items and the middleware redirect are conveniences, not the
boundary. All special-care reads and writes go through a single module
(`src/lib/specialCare.ts`) that re-checks access on every call, so no future
change can reach that data through a generic helper by accident.

## Running it locally

Requires Node 20+ and a PostgreSQL database.

```bash
npm install
cp .env.example .env          # then fill in DATABASE_URL and DIRECT_URL
npx prisma migrate deploy     # create the tables
npm run db:seed               # optional: demo data
npm run dev                   # http://localhost:3000
```

The seed prints four demo sign-ins (password `sodm12345`): the HOD, a faculty
counsellor with special-care access, and two plain faculty members — enough to
see the access rules working from each side.

Useful scripts: `npm run db:studio` (browse data), `npm run typecheck`,
`npm run build`. After changing `prisma/schema.prisma`, create a migration with
`npm run db:migrate` and commit it — deploys apply migrations automatically, so
an uncommitted schema change will not reach production.

## Deploying

Built for **Vercel + Neon Postgres**, both of which have a free tier that
comfortably covers a department.

1. Create a Neon project. Copy **both** connection strings it offers:
   the **pooled** one into `DATABASE_URL`, the **direct** one into `DIRECT_URL`.
   Serverless functions open many short-lived connections and will exhaust a
   direct connection; migrations, conversely, need a real session and cannot
   run through a pooler at all.

   `DIRECT_URL` is recommended but not required — if it is missing and
   `DATABASE_URL` points at a pooled Neon endpoint, the build derives the
   direct endpoint from it (Neon's pooled host is the direct host with
   `-pooler` inserted) and says so in the log.
2. Import this repository into Vercel.
3. Set the environment variables from `.env.example` in the Vercel project.
4. Add a **Vercel Blob** store to the project — this sets `BLOB_READ_WRITE_TOKEN`
   automatically and is what stores uploaded files.
5. Deploy. The build runs `prisma migrate deploy`, so the tables are created on
   the first deploy and kept up to date on every one after — there is no manual
   database step.
6. Create the first HOD account (see below), sign in, and add everyone else from
   **Users & access**.

`vercel.json` already registers the nightly cron that retries failed Drive
backups, and skips the Playwright browser download during the build.

**A note on function size.** Vercel allows 250 MB unzipped per serverless
function, and anything listed in `serverExternalPackages` (in `next.config.ts`)
is copied in whole with no tree-shaking. Only `@prisma/client` is listed there,
because its query engine is a native binary that cannot be bundled. Adding a
large library to that list — an earlier version of this app listed the 116 MB
`googleapis` meta-package — will break the build. Prefer a single-API package
(`@googleapis/drive`) and let Next bundle it.

### Creating the first account

There is no public sign-up, so a freshly deployed database has a full schema
and no users. Create the first HOD account with:

```bash
npm run create-admin
```

It prompts for name, email, password (not echoed) and designation, and creates
a single ADMIN user — no demo data. It refuses to overwrite an existing email,
and prints which database host it wrote to so there is no doubt whether it hit
Neon or your local copy.

To point it at production for the one command:

```bash
DATABASE_URL="<neon-pooled>" DIRECT_URL="<neon-direct>" npm run create-admin
```

Every field can also be supplied from the environment — `ADMIN_NAME`,
`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_DESIGNATION` — and whatever is set is
not prompted for.

Then sign in and add the rest of the department from **Users & access**. Use
`npm run db:seed` only for local development; it writes demo students, events
and care records that do not belong in production.

### Setting up the campus

The Director's Presentation rolls up all eleven AAFT schools, and a fresh
database has none of them. Create them with:

```bash
npm run setup-campus
```

It writes the schools and nothing else — no accounts, no passwords, no demo
month — and is safe to re-run. School names are set on create only, so a school
renamed on **Schools** keeps that name. Against production:

```bash
DATABASE_URL="<neon-pooled>" DIRECT_URL="<neon-direct>" npm run setup-campus
```

Then, from **Users & access**:

1. Create the Director — role **Director**, no school.
2. Create each Dean/HOD — role **HOD / Admin**, with their school set.
3. On **Settings → Branding**, set the Director's name and upload the AAFT logo.

Do **not** run `npm run db:seed:deck` against production. That is the demo seed
for local work: it creates a Director and ten dean accounts that all share one
published password, and fills September 2026 with transcribed figures and
invented faculty names.

### Fonts for the exported deck

PowerPoint stores font *names*, not the fonts themselves, so the exported deck
only looks right on a machine that has them. Georgia and Comic Sans MS already
ship with Windows and Office for Mac. These are the one-time installs on the
Director's machine:

**Poppins**, **League Spartan**, **DM Sans**, **Barlow** (Google Fonts) and
**Glacial Indifference** (free download). The app lists them on the Director's
Presentation page too. The source deck's table font, Canva Sans, is Canva-only
and cannot be installed anywhere; Poppins stands in for it.

## Google Drive backup

Every uploaded file is stored in Vercel Blob (what the app serves) **and**
copied to a department Google Drive folder, so records survive independently of
the hosting account and stay browsable by staff without signing in.

**Setup**

1. In Google Cloud, create a project and enable the **Google Drive API**.
2. Create a **service account** and download its JSON key.
3. Paste that JSON into `GOOGLE_SERVICE_ACCOUNT_KEY` as a single line.
4. In Drive, create two folders and share both with the service account's
   `client_email` as **Editor**:
   - a general department folder → `GOOGLE_DRIVE_ROOT_FOLDER_ID`
   - a **separate restricted folder**, shared with the HOD only →
     `GOOGLE_DRIVE_RESTRICTED_FOLDER_ID`
5. Set `CRON_SECRET` to any long random string.

The folder ID is the last part of the folder's URL in Drive.

**How it behaves**

- Files land in `<Module>/<Year>/`, named so a file found in Drive alone is
  still traceable back to its record.
- Special-care attachments go to the restricted folder — never the general one.
  If that folder is not configured, the mirror refuses rather than falling back.
- Mirroring happens in the background: a Drive outage never fails an upload.
- Anything not yet confirmed is retried nightly, and listed under
  **Reports → Drive backup status** so gaps are visible rather than silent.
- Deleting a file in the app leaves the Drive copy in place. The backup is
  append-only by design; clearing it is a deliberate manual step in Drive.

Without these variables the app works normally — uploads simply show as
"Drive backup pending" and the reports page explains why.

## Testing

```bash
npm run build && npx next start -p 3100     # in one terminal
npx playwright test                          # in another
```

The suite is deliberately small and covers the things that must never break
quietly: sign-in, that plain faculty cannot reach special-care records by nav
or by URL, that a counsellor can without being an admin, that exports are
HOD-only, and one full create-an-event round trip. For the deck: that only the
Director can export it, that a dean sees only their own school, that the
Director cannot reach special care, that a dean's submission crosses the
account line into the deck, and that locking a month holds.

## How it is put together

Next.js 15 (App Router) with server actions, Prisma over PostgreSQL, Tailwind,
and a small set of hand-rolled UI primitives in `src/components/ui`.

Sessions are stored in the database rather than signed into a cookie, so
deactivating someone or revoking their special-care access takes effect on their
very next request instead of whenever a token would have expired. Only a hash of
each session token is stored.

```
prisma/schema.prisma       every module's data model
src/lib/auth.ts            sign-in, sessions, requireUser / requireAdmin
src/lib/rbac.ts            the permission helpers every action calls
src/lib/specialCare.ts     the restricted data layer for welfare records
src/lib/drive.ts           the Google Drive backup mirror
src/lib/actions/           one server-action module per feature
src/lib/deck/              the Director's deck: geometry, type, data and the pptx builder
src/app/(dashboard)/       the app itself, one folder per module
```
