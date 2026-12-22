import { test, expect } from "@playwright/test";

test.describe("Assan Appointment — End-to-End User Workflows", () => {
  test("Landing page renders hero, navigation, and optional dark mode toggle", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Clinic scheduling software that gives your day back/i })
    ).toBeVisible();

    const toggle = page.getByRole("button", { name: /Switch to dark mode/i });
    await toggle.click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("Unauthenticated user visiting protected dashboard is redirected to /login", async ({ page }) => {
    await page.goto("/dashboard/patient");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("Login form displays API error gracefully using network mocking", async ({ page }) => {
    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "Invalid email or password" }),
      });
    });

    await page.goto("/login");
    await page.getByLabel("Email").fill("demo@assan.com");
    await page.getByLabel("Password").fill("wrongpass");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.getByRole("alert")).toHaveText("Invalid email or password");
  });

  test("Complete Doctor login workflow -> Dashboard overview -> Appointments -> Sign out", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("muhammad.ahmad@assan.com");
    await page.getByLabel("Password").fill("Doctor123!");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/dashboard\/doctor/);
    await expect(page.getByText(/Today's schedule/i).first()).toBeVisible();

    await page.getByRole("link", { name: "Availability" }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/doctor\/availability/);
    await expect(page.getByText("Working days")).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
