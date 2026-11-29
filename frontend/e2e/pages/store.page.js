class StorePage {
  constructor(page) {
    this.page = page;
    this.search = page.getByRole("searchbox", { name: "Search products" });
    this.category = page.getByLabel("Category");
    this.sort = page.getByLabel("Sort by");
    this.inStock = page.getByLabel("In stock only");
  }

  async openCatalog() {
    await this.page.goto("/products.html");
  }

  productCard(name) {
    return this.page.getByTestId("product-card").filter({ hasText: name });
  }

  async addProductToCart(name) {
    await this.productCard(name).getByRole("button", { name: `Add ${name} to cart` }).click();
  }

  async openCart() {
    await this.page.getByRole("link", { name: "Shopping cart" }).click();
  }

  async startCheckout() {
    await this.page.getByRole("button", { name: "Continue to checkout" }).click();
  }

  async selectDeliveryDate(offset = 0) {
    const dateButton = this.page.locator("#delivery-calendar [data-date]:not(:disabled)").nth(offset);
    await dateButton.click();
    return dateButton.getAttribute("data-date");
  }

  async placeDemoOrder() {
    await this.page.getByRole("button", { name: "Place demo order" }).click();
  }
}

module.exports = { StorePage };
