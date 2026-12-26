# 12. UI/UX DESIGN – HIGHEST PRIORITY

I want exceptional frontend design.

Do not generate a boring default admin dashboard.

The application must look like a professionally designed healthcare technology product.

### Visual direction

Use a modern, calm, welcoming and premium healthcare design.

Suggested colours:

- Deep navy: #183B56
- Teal: #238B84
- Soft mint: #EAF7F3
- Light background: #F7FAFC
- White cards: #FFFFFF
- Warm accent: #E8A66B
- Text: #263746

Use a consistent design system.

### Website landing page

Create an attractive public homepage containing:

1. Professional navigation bar.
2. Santhana Lakshmi programme branding.
3. Attractive hero section.
4. Clear programme introduction.
5. Our objectives.
6. How the programme works.
7. Counselling services.
8. Male and female reproductive health awareness.
9. Referral pathway.
10. Frequently asked questions.
11. Contact information.
12. Footer.

Include visually appealing illustrations, appropriate healthcare imagery, icons and subtle animations.

Do not use random unrelated stock photographs.

### Dashboard design

Use:

- Modern sidebar.
- Top navigation.
- Profile dropdown.
- Notification icon.
- Breadcrumbs.
- Responsive data tables.
- Search and filters.
- Statistics cards.
- Interactive charts.
- Clean empty states.
- Loading skeletons.
- Toast notifications.
- Confirmation dialogs.

### Form design

The clinical case sheet is large.

Do NOT put every field into one extremely long page.

Use multi-step forms with a progress indicator.

Example:

Step 1: Couple registration.

Step 2: Presenting complaint.

Step 3: Female partner history.

Step 4: Male partner history.

Step 5: Sexual and couple history.

Step 6: Lifestyle and family history.

Step 7: Clinical examination.

Step 8: Investigations.

Step 9: Preliminary assessment.

Step 10: Management and referral.

Step 11: Review and save.

Use:
- Section cards.
- Clear labels.
- Tooltips.
- Dropdowns.
- Radio buttons.
- Checkboxes.
- Date pickers.
- Conditional fields.
- Validation messages.
- Save draft.
- Autosave with appropriate safeguards.

Never lose data if the user accidentally navigates away.

### Female and male forms

Give the female and male assessments different visual section headers and clearly distinguish their information.

Use a consistent design language, not identical forms with irrelevant fields copied between them.

### Responsive design

The website must work on:

- Desktop.
- Laptop.
- Tablet.
- Mobile browser.

The mobile application must have native-feeling navigation, touch-friendly controls and responsive screens.

Do not simply embed the website inside a WebView and call it a mobile app.

### Accessibility

Support:
- Keyboard navigation.
- Readable typography.
- Good colour contrast.
- Screen-reader labels.
- Large touch targets.
- Clear validation feedback.

Support English and Telugu localization. Keep medical field definitions and stored data consistent across languages.

---

# 13. MOBILE APPLICATION REQUIREMENTS

Build a genuine React Native Expo application.

Provide:

- Splash screen.
- Login.
- Role-based navigation.
- Role-specific dashboards.
- Patient profile.
- Counsellor case management.
- Doctor supervision.
- Administrator overview.
- Multi-step clinical forms.
- Counselling session management.
- Reports.
- Appointments.
- Notifications.

Use the same backend APIs as the website.

Store authentication credentials securely using platform secure storage.

Do not cache sensitive medical reports or clinical records in unsecured offline storage.

Provide proper loading, error, empty and success states.

---

# ADDITIONS AND CORRECTIONS (if these conflict with the text above, these win)


- Fonts: Noto Sans with Noto Sans Telugu. Check Telugu screens for clipped or overflowing text.
- Accent #E8A66B and teal #238B84 may fail contrast for small text on white; verify, and use darker shades for text.
- Colour is never the only signal: GREEN/AMBER/RED always show their words.
- Counsellors may work on small screens and weak networks: autosave drafts to the server, show "Saved" or "Not saved", warn before leaving, never store clinical drafts unencrypted on the device or in localStorage.
- Illustrations: original SVG made for this project. No copyrighted posters from the source note.
- Patient screens use simple language; no clinical jargon or risk colours.
- Public content is general awareness taken from the reference documents and carries "consult a doctor".
- Mobile: a phone cannot reach the API through `localhost`; make the API URL configurable (LAN IP). Building an iOS app needs EAS or a Mac; record what was and was not tested.
