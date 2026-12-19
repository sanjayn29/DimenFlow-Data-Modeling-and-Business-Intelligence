import test from "node:test";
import assert from "node:assert/strict";
import { tables, joined, group, rejected, source } from "../src/data";
test("ETL rejects duplicate and invalid lines", () => {
  assert.equal(source.length, 502);
  assert.equal(rejected.length, 2);
  assert.equal(tables.fact_sales.length, 500);
  assert.equal(new Set(joined.map((r) => r.sales_line_id)).size, 500);
});
test("all facts resolve to dimension records", () => {
  for (const f of tables.fact_sales)
    for (const [name, rows] of Object.entries(tables).filter(([n]) =>
      n.startsWith("dim_"),
    )) {
      const k = name.slice(4) + "_key";
      assert.equal(rows.filter((r) => r[k] === f[k]).length, 1);
    }
  assert.ok(joined.some((r) => r.customer === "Unknown"));
});
test("line measures and roll-up totals reconcile", () => {
  for (const r of joined) {
    assert.equal(
      r.net_sales,
      Number(r.gross_sales) - Number(r.discount_amount),
    );
    assert.equal(r.profit, Number(r.net_sales) - Number(r.cost_amount));
  }
  assert.equal(
    group(joined, "category").reduce((a, r) => a + r.value, 0),
    joined.reduce((a, r) => a + Number(r.net_sales), 0),
  );
  assert.equal(new Set(joined.map((r) => r.order_id)).size, 250);
  assert.equal(new Set(joined.map((r) => String(r.date).slice(0, 7))).size, 12);
});
