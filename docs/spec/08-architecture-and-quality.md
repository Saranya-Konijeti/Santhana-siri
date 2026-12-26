# 2. TECHNOLOGY STACK

Use the following architecture.

### Frontend – Website
- Next.js
- React
- TypeScript
- Tailwind CSS
- Custom CSS
- Lucide React icons
- Recharts for charts and analytics

### Mobile Application
- React Native
- Expo
- TypeScript
- React Navigation or Expo Router

### Backend
- Node.js
- NestJS
- TypeScript
- REST APIs
- JWT authentication
- Refresh token authentication
- Role-based access control

### Database
- PostgreSQL
- Prisma ORM

### Other technologies
- React Hook Form
- Zod validation
- TanStack Query
- Secure file storage using S3-compatible storage
- Swagger API documentation
- Jest for backend testing
- Playwright for website end-to-end testing

Use a monorepo architecture.

Website and mobile application must communicate with the SAME backend APIs and database.

Create reusable shared TypeScript types, validation schemas and API utilities wherever practical.

Do not create separate databases for the website and mobile application.

---

# 14. PROJECT STRUCTURE

Use a clean monorepo structure similar to:

santhana-lakshmi/
│
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── styles/
│   │   └── public/
│   │
│   ├── mobile/
│   │   ├── app/
│   │   ├── components/
│   │   ├── screens/
│   │   ├── navigation/
│   │   ├── services/
│   │   └── assets/
│   │
│   └── api/
│       ├── src/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── admin/
│       │   ├── doctors/
│       │   ├── counsellors/
│       │   ├── couples/
│       │   ├── case-sheets/
│       │   ├── counselling/
│       │   ├── investigations/
│       │   ├── reports/
│       │   ├── referrals/
│       │   ├── appointments/
│       │   ├── analytics/
│       │   └── common/
│       └── prisma/
│
├── packages/
│   ├── shared-types/
│   ├── validation/
│   ├── api-client/
│   └── design-tokens/
│
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   ├── api-documentation.md
│   ├── user-manual.md
│   └── deployment.md
│
├── .env.example
├── README.md
└── package.json

You may improve this structure if necessary, but maintain separation of concerns.

---

# 15. DOCUMENTATION AND CODE QUALITY

This is extremely important.

I am a student developing and learning this project.

I want to understand every major part of the code.

Therefore:

1. Add meaningful docstrings to backend functions, services and important methods.
2. Add comments explaining complex business logic.
3. Explain database relationships.
4. Document every important API endpoint.
5. Explain authentication and authorization.
6. Explain why each important technology is used.
7. Add comments for non-obvious frontend logic.
8. Avoid unnecessary comments that simply repeat the code.
9. Use descriptive variable and function names.
10. Keep components small and reusable.
11. Avoid massive single-file implementations.
12. Follow TypeScript best practices.
13. Handle errors properly.
14. Never hardcode credentials or secrets.

Create README.md with:

- Project overview.
- Technology stack.
- Architecture.
- Folder structure.
- Installation instructions.
- Environment configuration.
- Database setup.
- Migration commands.
- Seed commands.
- Website startup.
- Mobile application startup.
- Backend startup.
- Testing instructions.
- Deployment instructions.

---

# 16. TESTING REQUIREMENTS

Do not consider the project complete merely because it compiles.

Test the following:

### Authentication tests
- Valid login.
- Invalid login.
- Expired tokens.
- Unauthorized access.
- Password reset.

### Permission tests
- Admin access.
- Doctor access.
- Counsellor access.
- Couple access.
- Prevent access to another couple's records.

### Functional tests
- Couple registration.
- Male case sheet.
- Female case sheet.
- Counselling sessions.
- Report upload.
- Report approval.
- Patient report visibility.
- Referrals.
- Follow-ups.
- Dashboard KPI calculations.

### Frontend tests
- Navigation.
- Responsive layouts.
- Form validation.
- Error states.
- Role-specific pages.

### Mobile tests
- Login.
- Navigation.
- API connectivity.
- Forms.
- Reports.
- Notifications.

Fix errors before declaring completion.

---

---

# 19. FINAL DELIVERABLES

At the end, I expect:

1. Fully functional website.
2. Fully functional Android/iOS mobile application.
3. Complete backend.
4. PostgreSQL database.
5. Complete Prisma schema and migrations.
6. All four role-based dashboards.
7. Complete male and female case sheets.
8. Counselling management.
9. Report upload and patient access.
10. Referral and follow-up management.
11. District-level KPI dashboard.
12. Secure authentication and permissions.
13. API documentation.
14. Proper docstrings and comments.
15. Complete README.
16. Environment configuration template.
17. Automated tests.
18. Deployment instructions.

Finally, provide a detailed implementation report containing:

- What has been completed.
- What remains incomplete.
- Technologies used.
- Database tables created.
- API endpoints implemented.
- Website routes.
- Mobile screens.
- Test results.
- Commands to run the complete project.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


- pnpm workspaces (use `node-linker=hoisted` if Expo/Metro needs it).
- Development needs only Node LTS and PostgreSQL (local install, Docker or a free hosted instance).
- Tests are written in the same session as the feature, never left to the end.
- API tests run against a separate test database.
- Mobile tests: Jest with React Native Testing Library, plus a written manual checklist on a real device.
- Include `GET /health`, a CI workflow (lint, typecheck, test, build), and a documented, actually tried database backup and restore.
