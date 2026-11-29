# Northstar Supply E2E Practice Store

A multi-page sample storefront for practicing Playwright end-to-end testing with Page Object Model (POM) and behavior-driven test scenarios. The frontend is served by Node.js and Express; Flask provides a small API with server-side validation.

## Run the website

Prerequisite: Docker Desktop with Docker Compose v2.

```sh
docker compose up --build
```

Open <http://localhost:3000>. The API health check is at <http://localhost:5000/api/health>. Stop the services with `Ctrl+C`, or run `docker compose down`.

The demo account is `manager@example.com` with password `Playwright123!`. Orders and products are sample data; checkout never takes payment. Cart data is stored in browser local storage and the demo sign-in in session storage.

## Pages and automation scenarios

| Page | URL | Scenarios |
| --- | --- | --- |
| Store home | `/` | Main navigation, category links, featured products, header search |
| Product catalog | `/products.html` | Search, category and sort dropdowns, stock checkbox, results, add-to-cart |
| Product details | `/product.html?id=p-101` | Query parameters, quantity input, details, add-to-cart |
| Cart | `/cart.html` | Empty state, quantity controls, remove item, totals, checkout navigation |
| Checkout | `/checkout.html` | Form fields, radio buttons, terms checkbox, accessible custom date picker, confirmation |
| Sign in | `/login.html` | Valid/invalid credentials, password field, remember-me checkbox, backend errors |
| Account | `/account.html` | Authenticated and unauthenticated states, sign out, order history |
| Contact | `/contact.html` | Required fields, email and length validation, select options, checkbox, status feedback |
| Confirmation | `/confirmation.html` | Query string, order status and delivery date |
| Automation lab | `/automation-lab.html` | Native dialogs, new tab, iframe, file upload, drag-and-drop, hover tooltip, keyboard actions, table filtering, range, modal |

Selectors intentionally cover accessible roles/names, labels, placeholders, ids, classes, text, `data-testid`, and form attributes. Use role/label locators first where practical; stable test IDs are provided for dynamic products and key controls.

## Playwright POM + BDD-style examples

The Playwright examples live in `frontend/e2e`. Feature scenarios use `Given / When / Then` names and reusable actions are in `frontend/e2e/pages/`. The practice lab page covers browser-level interactions such as native dialogs, popups, iframe locators, file uploads, drag-and-drop, and accessible modals.

```sh
cd frontend
npm ci
npx playwright install chromium
```

Start the app and API in another terminal with `docker compose up --build`, then run:

```sh
cd frontend
npm run test:e2e
```

Override the test base URL with `BASE_URL=http://localhost:3000`. The sample tests cover catalog search/filtering, successful checkout with date selection, and backend validation requests that bypass browser-side checks.

## Backend API and validation

The browser sends API calls to Express; Express forwards only the supported routes to Flask:

- `GET /api/health`, `GET /api/products`
- `POST /api/auth/login` — required fields, email format, and demo credentials
- `POST /api/cart/validate` — product ids, integer quantities, stock limits, and totals
- `POST /api/checkout` — contact/address fields, email/postal-code formats, delivery date, payment method, terms, product ids, and quantities
- `POST /api/contact` — required fields, email format, and input length limits

Invalid API payloads return HTTP 422 with field-level `errors`; malformed JSON bodies return HTTP 400. UI validation is not the security boundary: the E2E API scenarios exercise the backend directly.

Example:

```sh
curl -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"manager@example.com","password":"wrong"}'
```

## Project layout

```text
backend/app.py
frontend/public/
  index.html
  products.html, product.html, cart.html, checkout.html
  login.html, account.html, contact.html, confirmation.html
  assets/site.css, assets/site.js
frontend/e2e/pages/
frontend/e2e/specs/store.spec.js
frontend/playwright.config.js
frontend/public/automation-lab.html
docker-compose.yml
```

Catalog, account, and checkout are intentionally in-memory/demo features. Do not enter real payment or personal information.
