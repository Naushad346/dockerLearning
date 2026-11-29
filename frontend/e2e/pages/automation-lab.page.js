class AutomationLabPage {
  constructor(page) {
    this.page = page;
    this.employeeFilter = page.getByLabel("Filter team members");
    this.fileInput = page.getByLabel("Choose a fixture file");
  }

  async open() {
    await this.page.goto("/automation-lab.html");
  }

  async filterTeam(query) {
    await this.employeeFilter.fill(query);
  }

  async chooseFixture(name = "sample-fixture.json") {
    await this.fileInput.setInputFiles({
      name,
      mimeType: "application/json",
      buffer: Buffer.from('{"fixture":"playwright"}'),
    });
  }

  async runEmbeddedWidget() {
    const widget = this.page.frameLocator('iframe[title="Embedded support widget"]');
    await widget.getByRole("button", { name: "Check embedded widget" }).click();
    return widget.getByRole("status");
  }

  async queueReleaseChecks() {
    await this.page.locator('[data-draggable="release-checks"]').dragTo(this.page.getByTestId("drop-zone"));
  }
}

module.exports = { AutomationLabPage };
