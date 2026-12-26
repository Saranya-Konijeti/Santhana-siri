# Session 05 Learning

I built the public web landing page, language switch, reusable design components and role application shell. The landing page uses general programme information and does not show a diagnosis or fixed test package.

The login page sends credentials to the real NestJS API. The API returns an access token and a CSRF token; the browser keeps both in memory while the httpOnly refresh cookie stays in the browser. The CSRF cookie is readable by the app so a page reload can restore the double-submit header before renewing the access token. Mutating API requests and logout send that header. Clinical data is not written to browser localStorage.

I used an original SVG for the hero illustration rather than a stock photograph. The interface uses readable contrast, visible keyboard focus, large controls and responsive layouts.

Playwright checks the rendered workspace for each role, reloads the page to exercise silent refresh, and signs out to check that the cookie session is cleared.

## Viva questions

**Why keep the access token in memory?** It avoids making a long-lived bearer token available to script-readable browser storage.

**Why use an i18n context?** It lets landing and account screens switch English and Telugu without duplicating components.

**Why is Playwright useful here?** It verifies keyboard login and screenshots real rendered pages at required widths.

**Why is the app shell not a dashboard?** Session 12 owns charts and numbers; this session establishes navigation and workspace structure only.
