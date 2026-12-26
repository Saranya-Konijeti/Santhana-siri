Act as a senior full-stack software architect, UI/UX designer, backend developer, database architect, security engineer and mobile application developer.

Your task is to independently design and develop a complete, production-oriented healthcare programme management system called:

**Santhana Lakshmi – Digital Counselling & Couple Care Management System**

You must develop BOTH:

1. A fully functional responsive website.
2. A dedicated Android and iOS mobile application.

This is a real-world healthcare programme management application, not a simple CRUD project or a static dashboard.

Read the two reference documents provided in the project context:

- District programme implementation document for Santhana Lakshmi.
- Santhana Lakshmi Infertility History Taking & Case Sheet PDF.

Treat these documents as the primary functional requirements. Extract and implement their relevant information accurately.

Do not ignore any important field, section, workflow, referral process, counselling category or reporting requirement.

---

# 3. USER ROLES AND ACCESS CONTROL

Implement four main roles.

## ROLE 1: DISTRICT ADMINISTRATOR

The administrator has programme-level management access.

### Dashboard

Create a professional district-level dashboard containing:

- Total website visitors.
- Unique visitors.
- Registered users.
- Total registered couples.
- Total active doctors.
- Total active counsellors.
- Total counselling sessions.
- Completed counselling sessions.
- Pending counselling sessions.
- Total referrals.
- Reports uploaded.
- Pending report reviews.
- Follow-up appointments.
- Monthly registration statistics.

Include:

- Daily visitor analytics.
- Weekly and monthly registration trends.
- Male and female evaluation coverage.
- Primary versus secondary infertility distribution.
- PHC-wise registrations.
- Counsellor performance.
- Doctor-wise case distribution.
- Referral statistics.
- Programme KPI charts.

Provide filters:
- Date range.
- PHC/UPHC.
- Village.
- Doctor.
- Counsellor.
- Registration status.

Visitor analytics must use privacy-respecting aggregated information. Do not expose visitor identities or confidential clinical records through website analytics.

### Doctor management

Administrator can:

- Add doctors.
- Edit doctor profiles.
- Activate/deactivate accounts.
- Assign doctors to PHCs.
- View doctor activity.
- Reset accounts through a secure process.

### Counsellor management

- View all counsellors.
- View counsellor profiles.
- Monitor counselling activities.
- View assigned case counts.
- Monitor completed and pending sessions.

### Couple management

- View district-wide couple statistics.
- Search using Santhana Lakshmi ID.
- Filter registrations.
- View authorised programme-level case status.
- Export permitted reports.

### District reports

Generate:
- Monthly district reports.
- PHC-wise reports.
- Counsellor performance reports.
- Registration reports.
- Investigation completion reports.
- Referral reports.
- Programme KPI reports.

Support CSV, Excel and PDF exports.

---

## ROLE 2: DOCTOR

Doctors supervise counsellors and provide clinical oversight.

### Doctor dashboard

Display:

- Total assigned counsellors.
- Active counsellors.
- Total registered couples.
- New registrations.
- Cases requiring attention.
- Pending investigations.
- Cases awaiting referral.
- Follow-up due.
- Counselling session statistics.

### Counsellor management

Doctors must be able to:

- Create counsellor accounts.
- Generate unique counsellor IDs.
- Assign usernames and temporary passwords securely.
- Assign counsellors to PHCs.
- Assign male and female counsellors.
- Edit counsellor details.
- Activate/deactivate counsellor accounts.
- Assign couples to counsellors.
- Reassign cases.
- Monitor counsellor performance.

The district programme document proposes two counselling teams, each containing one male and one female counsellor.

Support this team structure, while allowing authorised administrators to configure additional teams.

### Case supervision

Doctors can:

- View cases assigned within their authorised scope.
- Review male and female case sheets.
- Review counselling session records.
- Review uploaded clinical documents.
- Add clinical review notes.
- Request additional information.
- Recommend specialist referral.
- Monitor follow-up.
- Record referral outcomes.

Doctors must not silently overwrite counsellor records. Maintain version history.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


## Programme context (from the District Collector note, dated 17.12.2026)
- District programme aim: raise the Total Fertility Rate from 1.49 to 1.80 by the end of 2029.
- Objectives: health check-ups, specialist support and basic diagnostics for couples awaiting pregnancy; counselling on fertility and gynaecological issues; early identification and management of causes of infertility; support for couples; safe and legal adoption; timely referral and continuity of care.
- The District Committee (Collector as Chairman, DM&HO as Member-Convenor, Nodal Officer and members) can be shown on an admin-editable "Programme committee" page. Do not hardcode officials' names.
- The TFR target is a district indicator. The app must never pressure a couple or show them targets.

## Permission matrix
| Data | Admin | Doctor | Counsellor | Couple |
|---|---|---|---|---|
| Aggregated statistics and KPIs | All | Own PHCs | Own cases | No |
| Couple ID, PHC, village, status flags | All | Own PHCs | Assigned | Own |
| Names and contact number | On explicit lookup, audited | Own PHCs | Assigned | Own |
| Clinical case sheet | **No** | Own PHCs, read + review notes | Assigned, read/write | Only the released summary of own record |
| Sexual history | No | Own PHCs | Assigned | Only what that partner said themselves |
| Trauma, coercion, safety concern | No | Own PHCs, access audited | Assigned, access audited | **Never shown to either partner** |
| Documents | Counts only | Upload, review, release | Upload, submit for review | Released and permitted for that partner |

- "Own PHCs" means the PHCs the doctor is assigned to.
- A release-capable reviewer is a doctor. A counsellor can never release a document.
- A request for a record outside scope returns 404, so existence is not leaked.
- One user has exactly one role. Staff accounts are never self-registered.

## Counselling teams
The programme proposes two teams, each with one male and one female counsellor, preferably a male Health Supervisor/Health Educator and a female Supervisor/Health Educator. Store designation on the counsellor profile.
