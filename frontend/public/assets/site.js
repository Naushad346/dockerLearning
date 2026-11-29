"use strict";

const PRODUCTS = [
  { id: "p-101", name: "Atlas Wireless Headphones", category: "Audio", price: 129.99, stock: 12, emoji: "🎧", badge: "Bestseller", description: "Clear, immersive sound and all-day comfort for deep work and your favorite playlists.", rating: "4.8", reviews: 124 },
  { id: "p-102", name: "Orbit Mechanical Keyboard", category: "Accessories", price: 89, stock: 8, emoji: "⌨️", badge: "Staff pick", description: "A satisfying, quiet mechanical keyboard with a compact layout designed for focused work.", rating: "4.7", reviews: 86 },
  { id: "p-103", name: "Studio USB-C Microphone", category: "Audio", price: 159.5, stock: 5, emoji: "🎙️", badge: "New", description: "Studio-quality voice capture for clear meetings, recordings, and remote collaboration.", rating: "4.9", reviews: 42 },
  { id: "p-104", name: "Summit Laptop Stand", category: "Accessories", price: 54.95, stock: 20, emoji: "💻", badge: "Everyday essential", description: "A sturdy, adjustable aluminum stand to make your desk setup more comfortable.", rating: "4.6", reviews: 203 }
];
const DEMO_ACCOUNT = { email: "manager@example.com", password: "Playwright123!" };

function readCart() {
  try {
    const cart = JSON.parse(localStorage.getItem("demo-store-cart") || "[]");
    return Array.isArray(cart) ? cart.filter((item) => PRODUCTS.some((product) => product.id === item.productId) && Number.isInteger(item.quantity) && item.quantity > 0) : [];
  } catch (error) {
    console.warn("Could not read the saved cart:", error);
    return [];
  }
}
function writeCart(cart) {
  localStorage.setItem("demo-store-cart", JSON.stringify(cart));
  updateCartCount();
}
function updateCartCount() {
  const count = readCart().reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll("[data-cart-count]").forEach((element) => { element.textContent = String(count); });
}
function money(value) { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value); }
function toast(message) {
  let node = document.querySelector("#toast");
  if (!node) {
    node = document.createElement("div");
    node.id = "toast";
    node.className = "toast";
    node.setAttribute("role", "status");
    node.setAttribute("aria-live", "polite");
    document.body.append(node);
  }
  node.textContent = message;
  node.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { node.hidden = true; }, 2800);
}
function fieldError(form, field, message) {
  const error = form.querySelector(`[data-error-for="${field}"]`);
  if (error) error.textContent = message || "";
  const control = form.elements.namedItem(field);
  if (control instanceof HTMLElement) {
    if (message) control.setAttribute("aria-invalid", "true");
    else control.removeAttribute("aria-invalid");
  }
}
function formStatus(form, message, isError = false) {
  const status = form.querySelector("[data-form-status]");
  if (!status) return;
  status.textContent = message;
  if (isError) status.dataset.error = "true";
  else status.removeAttribute("data-error");
}
async function postJSON(path, payload) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const data = await response.json();
  return { response, data };
}
function getProduct(productId) { return PRODUCTS.find((product) => product.id === productId); }
function addToCart(productId, quantity = 1) {
  const product = getProduct(productId);
  if (!product) return;
  const cart = readCart();
  const existing = cart.find((item) => item.productId === productId);
  const nextQuantity = (existing?.quantity || 0) + quantity;
  if (nextQuantity > product.stock) { toast(`Only ${product.stock} ${product.name} are available.`); return; }
  if (existing) existing.quantity = nextQuantity;
  else cart.push({ productId, quantity });
  writeCart(cart);
  toast(`${product.name} added to your cart.`);
}
function renderProducts() {
  const grid = document.querySelector("#product-grid");
  if (!grid) return;
  const query = (document.querySelector("#product-search")?.value || "").trim().toLowerCase();
  const category = document.querySelector("#category-filter")?.value || "all";
  const sort = document.querySelector("#sort-products")?.value || "featured";
  const inStockOnly = document.querySelector("#in-stock-only")?.checked || false;
  const products = PRODUCTS.filter((product) => (!query || `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query)) && (category === "all" || product.category === category) && (!inStockOnly || product.stock > 0));
  if (sort === "price-low") products.sort((a, b) => a.price - b.price);
  if (sort === "price-high") products.sort((a, b) => b.price - a.price);
  if (sort === "name") products.sort((a, b) => a.name.localeCompare(b.name));
  grid.innerHTML = products.length ? products.map((product) => `<article class="product-card" data-testid="product-card" data-category="${product.category.toLowerCase()}"><a class="product-art ${product.category.toLowerCase()}" href="/product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${product.name}"><span class="product-badge">${product.badge}</span><span class="emoji" aria-hidden="true">${product.emoji}</span></a><div class="product-info"><span class="product-category">${product.category}</span><h3><a href="/product.html?id=${encodeURIComponent(product.id)}" data-testid="product-name">${product.name}</a></h3><div class="rating" aria-label="${product.rating} out of 5 stars">★★★★★ <span>${product.rating} (${product.reviews})</span></div><div class="product-bottom"><div><div class="price">${money(product.price)}</div><div class="stock">${product.stock} in stock</div></div><button class="button" type="button" data-add-to-cart="${product.id}" aria-label="Add ${product.name} to cart">Add</button></div></div></article>`).join("") : '<p class="empty-state">No products match your filters. Try another search.</p>';
  const resultCount = document.querySelector("#result-count");
  if (resultCount) resultCount.textContent = `${products.length} product${products.length === 1 ? "" : "s"} found`;
}
function cartTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * .08;
  return { subtotal, tax, total: subtotal + tax };
}
function renderCart() {
  const list = document.querySelector("#cart-items");
  if (!list) return;
  const cart = readCart();
  const items = cart.map((item) => ({ ...getProduct(item.productId), quantity: item.quantity })).filter((item) => item.id);
  const totals = cartTotals(items);
  list.innerHTML = items.length ? items.map((item) => `<article class="cart-row" data-testid="cart-item" data-product-id="${item.id}"><span class="cart-thumb" aria-hidden="true">${item.emoji}</span><div><div class="cart-name">${item.name}</div><div class="cart-category">${item.category}</div><div class="quantity-control"><button type="button" data-quantity="-1" data-product-id="${item.id}" aria-label="Decrease ${item.name} quantity">−</button><input type="number" min="1" max="${item.stock}" value="${item.quantity}" data-quantity-input="${item.id}" aria-label="${item.name} quantity"><button type="button" data-quantity="1" data-product-id="${item.id}" aria-label="Increase ${item.name} quantity">+</button></div></div><div class="cart-price">${money(item.price * item.quantity)}<button class="remove-link" type="button" data-remove="${item.id}">Remove</button></div></article>`).join("") : '<p class="empty-state">Your cart is empty. <a href="/products.html">Browse the catalog</a> to find something you love.</p>';
  document.querySelector("#subtotal").textContent = money(totals.subtotal);
  document.querySelector("#tax").textContent = money(totals.tax);
  document.querySelector("#total").textContent = money(totals.total);
  document.querySelector("#checkout-button").disabled = !items.length;
  updateCartCount();
}
function updateCartQuantity(productId, quantity) {
  const product = getProduct(productId);
  const cart = readCart();
  const item = cart.find((entry) => entry.productId === productId);
  if (!item || !product) return;
  if (quantity < 1) {
    writeCart(cart.filter((entry) => entry.productId !== productId));
  } else if (quantity <= product.stock) {
    item.quantity = quantity;
    writeCart(cart);
  } else {
    toast(`Only ${product.stock} ${product.name} are available.`);
  }
  renderCart();
}
function renderProductDetail() {
  const container = document.querySelector("#product-detail");
  if (!container) return;
  const id = new URLSearchParams(location.search).get("id");
  const product = getProduct(id) || PRODUCTS[0];
  container.innerHTML = `<div class="detail-art ${product.category.toLowerCase()}" role="img" aria-label="${product.name} product image">${product.emoji}</div><section class="detail-info"><div class="breadcrumb"><a href="/">Home</a><span>/</span><a href="/products.html">Shop</a><span>/</span><span>${product.category}</span></div><span class="product-category">${product.category} · ${product.badge}</span><h1>${product.name}</h1><div class="rating" aria-label="${product.rating} out of 5 stars">★★★★★ <span>${product.rating} · ${product.reviews} reviews</span></div><p>${product.description}</p><div class="detail-price">${money(product.price)}</div><span class="stock">${product.stock} in stock · Free delivery over $100</span><div class="detail-qty"><label for="detail-quantity">Quantity</label><input id="detail-quantity" type="number" min="1" max="${product.stock}" value="1" data-testid="quantity-input"><button class="button" type="button" data-add-detail="${product.id}">Add to cart</button></div><div class="detail-features"><span>✓ Secure checkout</span><span>✓ 30-day returns</span><span>✓ One-year warranty</span></div><a class="text-link" href="/products.html">← Back to all products</a></section>`;
}
async function validateCart() {
  const items = readCart();
  const { response, data } = await postJSON("/api/cart/validate", { items });
  if (!response.ok) throw new Error(data.message || "We couldn't validate your cart.");
  return data;
}
async function initializeCheckout() {
  const summary = document.querySelector("#checkout-summary");
  if (!summary) return;
  try {
    const data = await validateCart();
    summary.innerHTML = `${data.items.map((item) => `<div class="summary-line"><span>${item.name} × ${item.quantity}</span><strong>${money(item.lineTotal)}</strong></div>`).join("")}<div class="summary-line"><span>Subtotal</span><strong>${money(data.subtotal)}</strong></div><div class="summary-line"><span>Tax</span><strong>${money(data.tax)}</strong></div><div class="summary-line total"><span>Total</span><strong>${money(data.total)}</strong></div>`;
  } catch (error) {
    summary.innerHTML = `<p class="notice error">${error.message}</p><a class="button secondary" href="/cart.html">Return to cart</a>`;
  }
}
function setupCalendar() {
  const calendar = document.querySelector("#delivery-calendar");
  if (!calendar) return;
  const today = new Date();
  let month = new Date(today.getFullYear(), today.getMonth(), 1);
  let selectedDate = "";
  const monthLabel = calendar.querySelector("[data-calendar-month]");
  const grid = calendar.querySelector("[data-calendar-grid]");
  const selection = calendar.querySelector("[data-selected-date]");
  const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  function draw() {
    monthLabel.textContent = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(month);
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const cells = weekdays.map((day) => `<span class="weekday" aria-hidden="true">${day}</span>`);
    for (let i = 0; i < first.getDay(); i++) cells.push('<span class="outside" aria-hidden="true"></span>');
    for (let day = 1; day <= last.getDate(); day++) {
      const current = new Date(month.getFullYear(), month.getMonth(), day);
      const iso = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const disabled = current < new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const classes = [iso === selectedDate ? "selected" : "", current.toDateString() === today.toDateString() ? "today" : ""].filter(Boolean).join(" ");
      cells.push(`<button type="button" class="${classes}" data-date="${iso}" aria-label="${new Intl.DateTimeFormat("en-US", { dateStyle: "full" }).format(current)}" ${disabled ? "disabled" : ""} aria-pressed="${iso === selectedDate}">${day}</button>`);
    }
    grid.innerHTML = cells.join("");
    const input = document.querySelector("#delivery-date");
    input.value = selectedDate;
    selection.textContent = selectedDate ? `Selected: ${new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(`${selectedDate}T12:00:00`))}` : "Choose an available delivery date.";
  }
  calendar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-calendar-shift], [data-date]");
    if (!button) return;
    if (button.dataset.calendarShift) {
      month = new Date(month.getFullYear(), month.getMonth() + Number(button.dataset.calendarShift), 1);
      draw();
    } else {
      selectedDate = button.dataset.date;
      draw();
    }
  });
  draw();
}
function setupForms() {
  const login = document.querySelector("#login-form");
  if (login) login.addEventListener("submit", async (event) => {
    event.preventDefault();
    formStatus(login, "");
    fieldError(login, "email", "");
    fieldError(login, "password", "");
    const button = login.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const { response, data } = await postJSON("/api/auth/login", Object.fromEntries(new FormData(login)));
      if (!response.ok) {
        Object.entries(data.errors || {}).forEach(([field, message]) => fieldError(login, field, message));
        formStatus(login, data.message, true);
        return;
      }
      sessionStorage.setItem("demo-store-user", JSON.stringify(data.user));
      formStatus(login, data.message);
      setTimeout(() => { location.href = "/account.html"; }, 500);
    } catch (error) {
      console.error("Login request failed:", error);
      formStatus(login, "The sign-in service is unavailable. Please try again.", true);
    } finally { button.disabled = false; }
  });
  const checkout = document.querySelector("#checkout-form");
  if (checkout) checkout.addEventListener("submit", async (event) => {
    event.preventDefault();
    formStatus(checkout, "");
    ["name", "email", "address", "city", "postalCode", "deliveryDate"].forEach((field) => fieldError(checkout, field, ""));
    const button = checkout.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const { response, data } = await postJSON("/api/checkout", { ...Object.fromEntries(new FormData(checkout)), terms: checkout.elements.namedItem("terms").checked, items: readCart() });
      if (!response.ok) {
        Object.entries(data.errors || {}).forEach(([field, message]) => fieldError(checkout, field, message));
        formStatus(checkout, data.message, true);
        return;
      }
      localStorage.removeItem("demo-store-cart");
      sessionStorage.setItem("demo-store-order", JSON.stringify(data.order));
      location.href = `/confirmation.html?order=${encodeURIComponent(data.order.id)}`;
    } catch (error) {
      console.error("Checkout request failed:", error);
      formStatus(checkout, "The checkout service is unavailable. Please try again.", true);
    } finally { button.disabled = false; updateCartCount(); }
  });
  const contact = document.querySelector("#contact-form");
  if (contact) contact.addEventListener("submit", async (event) => {
    event.preventDefault();
    formStatus(contact, "");
    ["name", "email", "message"].forEach((field) => fieldError(contact, field, ""));
    const button = contact.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const { response, data } = await postJSON("/api/contact", Object.fromEntries(new FormData(contact)));
      if (!response.ok) {
        Object.entries(data.errors || {}).forEach(([field, message]) => fieldError(contact, field, message));
        formStatus(contact, data.message, true);
        return;
      }
      contact.reset();
      formStatus(contact, data.message);
    } catch (error) {
      console.error("Contact request failed:", error);
      formStatus(contact, "The message service is unavailable. Please try again.", true);
    } finally { button.disabled = false; }
  });
}
function renderAccount() {
  const card = document.querySelector("#account-content");
  if (!card) return;
  let user;
  try { user = JSON.parse(sessionStorage.getItem("demo-store-user") || "null"); } catch (error) { console.warn("Could not read demo account:", error); }
  if (!user) {
    card.innerHTML = '<div class="notice error">Please sign in to view your account. <a href="/login.html">Go to sign in</a></div>';
    return;
  }
  const order = JSON.parse(sessionStorage.getItem("demo-store-order") || "null");
  card.innerHTML = `<h2>Welcome, ${user.name}</h2><p class="page-lede">Signed in as ${user.email} · ${user.role}</p><div class="notice">Your demo account is ready for test scenarios. Use the sign-out control to test authenticated navigation.</div>${order ? `<h3 style="margin-top:22px">Recent order</h3><p class="page-lede">Order ${order.id} · ${order.status} · Delivery ${order.deliveryDate}</p>` : ""}<button class="button secondary" type="button" data-sign-out>Sign out</button>`;
}
function setupAutomationLab() {
  const nav = document.querySelector(".main-nav");
  if (nav && !nav.querySelector('[data-automation-nav]')) {
    const link = document.createElement("a");
    link.href = "/automation-lab.html";
    link.textContent = "Automation lab";
    link.dataset.automationNav = "";
    if (location.pathname === "/automation-lab.html") link.setAttribute("aria-current", "page");
    nav.append(link);
  }
  const filter = document.querySelector("#employee-filter");
  if (filter) filter.addEventListener("input", () => {
    const query = filter.value.trim().toLowerCase();
    document.querySelectorAll("#employee-table tbody tr").forEach((row) => {
      row.hidden = !row.textContent.toLowerCase().includes(query);
    });
  });
  const range = document.querySelector("#priority-range");
  if (range) range.addEventListener("input", () => { document.querySelector("#priority-value").textContent = range.value; });
  const upload = document.querySelector("#fixture-upload");
  if (upload) upload.addEventListener("change", () => {
    document.querySelector("#upload-result").textContent = upload.files.length ? `Selected: ${upload.files[0].name} (${upload.files[0].size} bytes)` : "No file selected.";
  });
  document.querySelectorAll("[data-native-dialog]").forEach((button) => button.addEventListener("click", () => {
    const result = document.querySelector("#dialog-result");
    if (button.dataset.nativeDialog === "alert") {
      window.alert("Northstar demo alert");
      result.textContent = "Alert dismissed.";
    }
    if (button.dataset.nativeDialog === "confirm") {
      result.textContent = window.confirm("Continue with this demo action?") ? "You chose OK." : "You chose Cancel.";
    }
    if (button.dataset.nativeDialog === "prompt") {
      const answer = window.prompt("Enter a sample test value:", "Playwright");
      result.textContent = answer === null ? "Prompt cancelled." : `You entered: ${answer}`;
    }
  }));
  document.querySelectorAll("[data-open-tab]").forEach((button) => button.addEventListener("click", () => {
    const tab = window.open(button.dataset.openTab, "_blank", "noopener");
    if (!tab) toast("The browser blocked the new tab. Allow pop-ups to test this control.");
  }));
  document.querySelectorAll("[data-draggable]").forEach((token) => token.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", token.dataset.draggable);
    event.dataTransfer.effectAllowed = "move";
  }));
  const dropZone = document.querySelector("#drop-zone");
  if (dropZone) {
    dropZone.addEventListener("dragover", (event) => { event.preventDefault(); dropZone.dataset.over = "true"; });
    dropZone.addEventListener("dragleave", () => { delete dropZone.dataset.over; });
    dropZone.addEventListener("drop", (event) => {
      event.preventDefault();
      delete dropZone.dataset.over;
      const value = event.dataTransfer.getData("text/plain");
      const token = document.querySelector(`[data-draggable="${CSS.escape(value)}"]`);
      if (token) {
        dropZone.append(token);
        document.querySelector("#drag-result").textContent = `${value} moved to the selected queue.`;
      }
    });
  }
}
document.addEventListener("click", (event) => {
  const target = event.target.closest("button, [data-sign-out]");
  if (!target) return;
  if (target.dataset.addToCart) addToCart(target.dataset.addToCart);
  if (target.dataset.addDetail) {
    const quantity = Number(document.querySelector("#detail-quantity").value);
    if (!Number.isInteger(quantity) || quantity < 1) { toast("Enter a quantity of at least one."); return; }
    addToCart(target.dataset.addDetail, quantity);
  }
  if (target.dataset.quantity) {
    const item = readCart().find((entry) => entry.productId === target.dataset.productId);
    updateCartQuantity(target.dataset.productId, (item?.quantity || 0) + Number(target.dataset.quantity));
  }
  if (target.dataset.remove) {
    writeCart(readCart().filter((item) => item.productId !== target.dataset.remove));
    renderCart();
    toast("Item removed from your cart.");
  }
  if (target.dataset.signOut !== undefined) {
    sessionStorage.removeItem("demo-store-user");
    location.href = "/login.html";
  }
  if (target.id === "checkout-button" && !target.disabled) location.href = "/checkout.html";
});
document.addEventListener("change", (event) => {
  if (event.target.matches("[data-quantity-input]")) updateCartQuantity(event.target.dataset.quantityInput, Number(event.target.value));
  if (event.target.matches("#category-filter, #sort-products, #in-stock-only")) renderProducts();
});
document.addEventListener("input", (event) => { if (event.target.matches("#product-search")) renderProducts(); });
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.target.matches(".header-search")) {
    const query = event.target.value.trim();
    location.href = query ? `/products.html?query=${encodeURIComponent(query)}` : "/products.html";
  }
});
document.addEventListener("DOMContentLoaded", () => {
  const query = new URLSearchParams(location.search).get("query");
  if (query && document.querySelector("#product-search")) document.querySelector("#product-search").value = query;
  const category = new URLSearchParams(location.search).get("category");
  const categoryFilter = document.querySelector("#category-filter");
  if (category && categoryFilter && [...categoryFilter.options].some((option) => option.value === category)) categoryFilter.value = category;
  updateCartCount();
  renderProducts();
  renderCart();
  renderProductDetail();
  initializeCheckout();
  setupCalendar();
  setupForms();
  renderAccount();
  setupAutomationLab();
});
