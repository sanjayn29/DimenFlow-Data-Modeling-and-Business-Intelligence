import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
test("retail learning workflow", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://127.0.0.1:5173");
  await page.getByRole("button", { name: "Start Exploring" }).click();
  await page.getByRole("button", { name: "Transform Data" }).click();
  await expect(
    page.getByRole("heading", { name: "Sales facts · measurements" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Schema Visualizer", exact: true })
    .click();
  await page.getByRole("button", { name: "Snowflake schema" }).click();
  await expect(
    page.locator(".react-flow__node").filter({ hasText: "dim_subcategory" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Slowly Changing Dimensions", exact: true })
    .click();
  await page.getByRole("button", { name: "Apply Change" }).click();
  await expect(
    page.getByRole("cell", { name: "Chennai", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "SQL Playground", exact: true })
    .click();
  await page
    .getByLabel("SQL editor")
    .fill("SELECT COUNT(*) AS lines FROM fact_sales");
  await page.getByRole("button", { name: "Run Query" }).click();
  await expect(
    page.getByRole("cell", { name: "500", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "OLAP Operations", exact: true })
    .click();
  await page.getByRole("button", { name: "Next step" }).click();
  await expect(
    page.getByRole("cell", { name: "2025", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("case study rejects invalid lines and loads a queryable warehouse", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:5173/#retail-sales-case-study");
  await page
    .getByRole("button", { name: "Load sample CSV", exact: true })
    .click();
  for (let i = 1; i < 9; i++)
    await page.getByRole("button", { name: "Next step", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Duplicate sales line", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "BI dashboard", exact: true }).click();
  await expect(page.getByText("250", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name:"Store", exact: true }).selectOption("Chennai");
  await expect(page.getByText("50", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "SQL editor", exact: true }).click();
  await page
    .getByLabel("SQL editor", { exact: true })
    .fill("SELECT COUNT(DISTINCT order_id) AS orders FROM fact_sales");
  await page.getByRole("button", { name: "Run Query" }).click();
  await expect(
    page.getByRole("cell", { name: "250", exact: true }),
  ).toBeVisible();
});
