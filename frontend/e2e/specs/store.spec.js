const { test, expect } = require("@playwright/test");
const { AutomationLabPage } = require("../pages/automation-lab.page");
const { StorePage } = require("../pages/store.page");

test.describe("Feature: Northstar Supply demo storefront", () => {
  test("Given a shopper filters the catalog, when they search by product name, then matching products are shown", async ({ page }) => {
    const store = new StorePage(page);
    await store.openCatalog();

    await store.search.fill("headphones");
    await expect(page.getByTestId("product-card")).toHaveCount(1);
    await expect(page.getByTestId("product-name")).toHaveText("Atlas Wireless Headphones");
    await store.search.clear();
    await store.category.selectOption("Accessories");
    await store.sort.selectOption("price-low");
    await store.inStock.check();
    await expect(page.getByTestId("product-card")).toHaveCount(2);
  });

  test("Given the catalog page, when common locator strategies are used, then stable elements can be identified", async ({ page }) => {
    const store = new StorePage(page);
    await store.openCatalog();

    await expect(page.getByRole("heading", { name: "Find your next favorite." })).toBeVisible();
    await expect(page.getByPlaceholder("Try headphones or keyboard")).toBeVisible();
    await expect(page.locator("#category-filter")).toHaveValue("all");
    await expect(page.locator("article.product-card").first()).toBeVisible();
    await expect(page.getByTestId("product-card")).toHaveCount(4);
    await expect(page.getByText("Atlas Wireless Headphones", { exact: true })).toBeVisible();
    await expect(page.locator('xpath=//article[@data-testid="product-card"]')).toHaveCount(4);
  });

  test("Given a valid cart, when the shopper selects a delivery date and checks out, then an order is confirmed", async ({ page }) => {
    const store = new StorePage(page);
    await store.openCatalog();
    await store.addProductToCart("Atlas Wireless Headphones");
    await store.openCart();
    await expect(page.getByTestId("cart-item")).toContainText("Atlas Wireless Headphones");
    await store.startCheckout();

    await page.getByLabel("Full name").fill("Alex Morgan");
    await page.getByLabel("Email address").fill("alex@example.com");
    await page.getByLabel("Street address").fill("123 Market Street");
    await page.getByLabel("City").fill("San Francisco");
    await page.getByLabel("Postal code").fill("94105");
    await store.selectDeliveryDate();
    await page.getByLabel(/I agree to the sample store's/).check();
    await store.placeDemoOrder();

    await expect(page.getByRole("heading", { name: "Thanks for your order!" })).toBeVisible();
    await expect(page.locator("#order-confirmation")).toContainText("DEMO-");
  });

  test("Given invalid checkout data, when requests bypass the browser form, then the backend reports field errors", async ({ request }) => {
    const response = await request.post("/api/checkout", {
      data: {
        name: "",
        email: "not-an-email",
        address: "",
        city: "",
        postalCode: "!",
        deliveryDate: "not-a-date",
        paymentMethod: "cash",
        terms: false,
        items: [],
      },
    });
    expect(response.status()).toBe(422);
    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.errors).toMatchObject({
      name: expect.any(String),
      email: expect.any(String),
      address: expect.any(String),
      deliveryDate: expect.any(String),
      paymentMethod: expect.any(String),
      terms: expect.any(String),
      items: expect.any(String),
    });
  });

  test("Given unknown or over-stock cart items, when the cart API validates them, then the backend rejects the payload", async ({ request }) => {
    const response = await request.post("/api/cart/validate", {
      data: { items: [{ productId: "unknown", quantity: 1 }, { productId: "p-101", quantity: 99 }] },
    });
    expect(response.status()).toBe(422);
    const body = await response.json();
    expect(body.errors["items.0.productId"]).toBe("This product is not available.");
    expect(body.errors["items.1.quantity"]).toBe("Only 12 are available.");
  });

  test("Given incomplete contact details, when the contact API validates the message, then the backend returns field errors", async ({ request }) => {
    const response = await request.post("/api/contact", {
      data: { name: " ", email: "not-an-email", message: "" },
    });
    expect(response.status()).toBe(422);
    const body = await response.json();
    expect(body.errors).toMatchObject({
      name: expect.any(String),
      email: "Enter a valid email address.",
      message: expect.any(String),
    });
  });

  test("Given invalid credentials, when a shopper signs in, then the backend returns a password error", async ({ request }) => {
    const response = await request.post("/api/auth/login", {
      data: { email: "manager@example.com", password: "wrong-password" },
    });
    expect(response.status()).toBe(422);
    const body = await response.json();
    expect(body.errors.password).toBe("The password is incorrect.");
  });

  test("Given a demo shopper, when they sign in with valid credentials, then their account is available", async ({ page }) => {
    await page.goto("/login.html");
    await page.getByLabel("Email address").fill("manager@example.com");
    await page.getByLabel("Password").fill("Playwright123!");
    await page.getByLabel("Keep me signed in").check();
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/account\.html$/);
    await expect(page.getByRole("heading", { name: "Welcome, Alex Morgan" })).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login\.html$/);
  });

  test("Given an automation playground, when the tester filters and interacts with controls, then the expected UI state is exposed", async ({ page }) => {
    const lab = new AutomationLabPage(page);
    await lab.open();
    await lab.filterTeam("Sam");
    await expect(page.locator("#employee-table tbody tr:visible")).toHaveCount(1);
    await expect(page.locator("#employee-table tbody")).toContainText("Sam Kim");

    await lab.chooseFixture();
    await expect(page.getByRole("status").filter({ hasText: "sample-fixture.json" })).toBeVisible();
    await lab.queueReleaseChecks();
    await expect(page.getByTestId("drop-zone")).toContainText("Release checks");
    await expect(page.getByRole("status").filter({ hasText: "moved to the selected queue" })).toBeVisible();

    const widgetStatus = await lab.runEmbeddedWidget();
    await expect(widgetStatus).toHaveText("Widget is ready.");
    await page.getByLabel("Region").selectOption("west");
    await page.getByLabel("Urgent").check();
    await page.getByLabel("Notify my team").check();
    await page.getByLabel(/Effort:/).fill("5");
    await expect(page.locator("#priority-value")).toHaveText("5");
    await page.getByLabel("Keyboard input").fill("ship a reliable release");
    await page.getByLabel("Keyboard input").press("Enter");
    await expect(page.getByRole("status").filter({ hasText: "Submitted: ship a reliable release" })).toBeVisible();
  });

  test("Given browser-level interactions, when the tester opens dialogs and a new tab, then each target is independently addressable", async ({ page }) => {
    const lab = new AutomationLabPage(page);
    await lab.open();

    page.once("dialog", async (dialog) => {
      expect(dialog.type()).toBe("alert");
      await dialog.accept();
    });
    await page.getByRole("button", { name: "Open alert" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Alert dismissed." })).toBeVisible();

    page.once("dialog", async (dialog) => {
      expect(dialog.type()).toBe("confirm");
      await dialog.dismiss();
    });
    await page.getByRole("button", { name: "Open confirm" }).click();
    await expect(page.getByRole("status").filter({ hasText: "You chose Cancel." })).toBeVisible();

    page.once("dialog", async (dialog) => {
      expect(dialog.type()).toBe("prompt");
      await dialog.accept("from a test");
    });
    await page.getByRole("button", { name: "Open prompt" }).click();
    await expect(page.getByRole("status").filter({ hasText: "You entered: from a test" })).toBeVisible();

    await page.getByRole("button", { name: "Open details dialog" }).click();
    await expect(page.getByRole("dialog", { name: "Sample product details" })).toBeVisible();
    await page.getByRole("button", { name: "Close dialog" }).click();
    const popupPromise = page.waitForEvent("popup");
    await page.getByTestId("new-tab-link").click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(/products\.html\?source=automation-lab/);
  });
});
