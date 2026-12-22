// Assan Appointment — Selenium WebDriver Automated Test Suite
// Run app: npm.cmd run dev
// Run tests:
//   $env:TEST_EMAIL="selenium.patient@assan.test"
//   $env:TEST_PASSWORD="SeleniumPass123!"
//   node tests/selenium-assan.test.js

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { Builder, By, until } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const TEST_EMAIL = process.env.TEST_EMAIL || "selenium.patient@assan.test";
const TEST_PASSWORD = process.env.TEST_PASSWORD || "SeleniumPass123!";
const SCREENSHOT_DIR = path.resolve(process.cwd(), "tests", "selenium-screenshots");

async function saveScreenshot(driver, filename) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const base64 = await driver.takeScreenshot();
  const fullPath = path.join(SCREENSHOT_DIR, filename);
  fs.writeFileSync(fullPath, base64, "base64");
  return fullPath;
}

async function main() {
  const options = new chrome.Options();
  options.addArguments("--window-size=1366,900");
  if (process.env.HEADLESS !== "false") {
    options.addArguments("--headless=new");
  }

  const driver = await new Builder()
    .forBrowser("chrome")
    .setChromeOptions(options)
    .build();

  const results = [];
  const screenshots = [];

  async function check(id, description, fn) {
    try {
      await fn();
      results.push(`${id}: PASS — ${description}`);
    } catch (e) {
      results.push(`${id}: FAIL — ${description} (${e.message})`);
      process.exitCode = 1;
    }
  }

  try {
    // SEL-01: Open signup page and verify the signup form is visible
    await check("SEL-01", "Signup page renders form and heading", async () => {
      await driver.get(`${BASE_URL}/signup`);
      await driver.wait(until.elementLocated(By.css("form")), 25000);
      const heading = await driver.findElement(By.css("h1")).getText();
      assert.match(heading, /Create account/i);
      assert.match(await driver.getTitle(), /Assan Appointment/i);
      screenshots.push(await saveScreenshot(driver, "SEL-01-signup.png"));
    });

    // SEL-02: Invalid signup shows validation feedback and blocks submission
    await check("SEL-02", "Invalid email/short password blocked on signup", async () => {
      await driver.get(`${BASE_URL}/signup`);
      await driver.wait(until.elementLocated(By.css("form")), 25000);

      await driver.findElement(By.id("name")).sendKeys("Test Patient");
      const emailInput = await driver.findElement(By.id("email"));
      await emailInput.sendKeys("not-an-email");
      await driver.findElement(By.id("password")).sendKeys("123");
      await driver.findElement(By.id("confirmPassword")).sendKeys("123");

      await driver.findElement(By.css('button[type="submit"]')).click();
      await driver.sleep(400);

      const isEmailValid = await driver.executeScript(
        "return arguments[0].checkValidity();",
        emailInput
      );
      const validationMsg = await driver.executeScript(
        "return arguments[0].validationMessage;",
        emailInput
      );
      const currentUrl = await driver.getCurrentUrl();

      assert.equal(isEmailValid, false, "Expected invalid email to fail validation");
      assert.ok(validationMsg.length > 0, "Expected browser validation message");
      assert.ok(currentUrl.includes("/signup"), "User must remain on /signup");

      screenshots.push(await saveScreenshot(driver, "SEL-02-invalid-signup.png"));
    });

    // SEL-03: Valid patient login reaches /dashboard/patient
    await check("SEL-03", "Valid patient login redirects to /dashboard/patient", async () => {
      await driver.get(`${BASE_URL}/login`);
      await driver.wait(until.elementLocated(By.css("form")), 25000);

      await driver.findElement(By.id("email")).sendKeys(TEST_EMAIL);
      await driver.findElement(By.id("password")).sendKeys(TEST_PASSWORD);
      await driver.findElement(By.css('button[type="submit"]')).click();

      await driver.wait(
        async () => (await driver.getCurrentUrl()).includes("/dashboard/patient"),
        25000
      );
      await driver.wait(until.elementLocated(By.css("h1")), 15000);
      await driver.sleep(500);

      screenshots.push(await saveScreenshot(driver, "SEL-03-patient-dashboard.png"));
    });

    // SEL-04: Find Doctors search & Doctor Profile detail modal
    await check("SEL-04", "Find Doctors search filters Sahiwal doctor & opens detail popup", async () => {
      await driver.get(`${BASE_URL}/dashboard/patient/doctors`);
      const searchInput = await driver.wait(
        until.elementLocated(By.css('input[aria-label="Search doctors"]')),
        25000
      );
      await searchInput.sendKeys("Ayesha");
      await driver.sleep(400);

      const detailsBtn = await driver.wait(
        until.elementLocated(By.xpath('//button[normalize-space()="Details"]')),
        10000
      );
      await detailsBtn.click();

      const dialog = await driver.wait(
        until.elementLocated(By.css('[role="dialog"]')),
        10000
      );
      const modalText = await dialog.getText();
      assert.ok(modalText.includes("Dr. Ayesha Sajjad"), "Expected Dr. Ayesha Sajjad in modal");
      assert.ok(modalText.includes("0315 0402122"), "Expected Sahiwal clinic phone in modal");
      await driver.sleep(300);

      screenshots.push(await saveScreenshot(driver, "SEL-04-doctor-detail-popup.png"));
    });

    // SEL-05: Logout clears session and blocks direct dashboard access
    await check("SEL-05", "Sign out redirects to /login and blocks protected routes", async () => {
      await driver.get(`${BASE_URL}/dashboard/patient`);
      const signOutBtn = await driver.wait(
        until.elementLocated(By.xpath('//button[contains(.,"Sign out")]')),
        15000
      );
      await signOutBtn.click();

      await driver.wait(async () => (await driver.getCurrentUrl()).includes("/login"), 15000);

      await driver.get(`${BASE_URL}/dashboard/patient`);
      await driver.wait(async () => (await driver.getCurrentUrl()).includes("/login"), 15000);
      assert.ok((await driver.getCurrentUrl()).includes("/login"));

      screenshots.push(await saveScreenshot(driver, "SEL-05-logged-out-redirect.png"));
    });
  } finally {
    console.log("\n==================================================");
    console.log("  SELENIUM WEBDRIVER EXECUTION RESULTS (CHROME)   ");
    console.log("==================================================");
    console.log(results.join("\n"));
    console.log("\nCaptured Screenshots:");
    screenshots.forEach((s) => console.log(`  - ${s}`));
    console.log("==================================================\n");
    await driver.quit();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
