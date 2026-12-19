import catalog from "./data/catalog.json";
export type Row = Record<string, string | number>;
export const { products, categories, stores, names } = catalog;
export const raw = Array.from({ length: 500 }, (_, i) => {
  const p = (i * 13 + Math.floor(i / 20)) % 20,
    c = (Math.floor(i / 2) * 7) % 30,
    s = (Math.floor(i / 2) * 3) % 5;
  return {
    line: i + 1,
    order: 1000 + Math.floor(i / 2),
    product: products[p],
    category: categories[p % 4],
    customer:
      Math.floor(i / 2) === 39
        ? ""
        : names[c % 10] + " " + ["Rao", "Kumar", "Iyer"][Math.floor(c / 10)],
    store: stores[s] + " Central",
    city: stores[s],
    date: new Date(Date.UTC(2025, 0, 1 + (Math.floor(i / 2) * 364) / 249))
      .toISOString()
      .slice(0, 10)
      .split("-")
      .reverse()
      .join("/"),
    qty: (i % 4) + 1,
    price: 120 + p * 85,
    discount: i % 3 === 0 ? 20 : 0,
  };
});
export const source = [...raw, raw[0], { ...raw[1], line: 501, qty: -1 }];
export function buildWarehouse(records: typeof source) {
  const tables: Record<string, Row[]> = {
    fact_sales: [],
    dim_product: [],
    dim_customer: [{ customer_key: 0, customer: "Unknown" }],
    dim_date: [],
    dim_store: [],
    dim_promotion: [],
  };
  function key(table: string, fields: Row) {
    const rows = tables["dim_" + table],
      id = table + "_key";
    const found = rows.find((r) =>
      Object.keys(fields).every((k) => r[k] === fields[k]),
    );
    if (found) return Number(found[id]);
    const next = Number(rows.at(-1)?.[id] ?? 0) + 1;
    rows.push({ [id]: next, ...fields });
    return next;
  }
  const seen = new Set<number>();
  const rejected: Row[] = [];
  for (const r of records) {
    const reason = seen.has(r.line)
      ? "Duplicate sales line"
      : r.qty <= 0
        ? "Quantity must be positive"
        : "";
    if (reason) {
      rejected.push({ ...r, reason });
      continue;
    }
    seen.add(r.line);
    const gross = r.price * r.qty,
      net = gross - r.discount,
      cost = Math.round(gross * 0.65);
    tables.fact_sales.push({
      sales_line_id: r.line,
      order_id: r.order,
      product_key: key("product", { product: r.product, category: r.category }),
      customer_key: r.customer ? key("customer", { customer: r.customer }) : 0,
      date_key: key("date", { date: r.date.split("/").reverse().join("-") }),
      store_key: key("store", { store: r.store, city: r.city }),
      promotion_key: key("promotion", {
        promotion: r.discount ? "Sale" : "Regular",
      }),
      quantity: r.qty,
      gross_sales: gross,
      discount_amount: r.discount,
      net_sales: net,
      cost_amount: cost,
      profit: net - cost,
    });
  }
  return { tables, rejected };
}
export const { tables, rejected } = buildWarehouse(source);
export const joined = tables.fact_sales.map((f) =>
  Object.assign(
    {},
    f,
    ...Object.entries(tables)
      .filter(([k]) => k.startsWith("dim_"))
      .map(([k, rows]) =>
        rows.find((r) => r[k.slice(4) + "_key"] === f[k.slice(4) + "_key"]),
      ),
  ),
) as Row[];
export const money = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export function group(rows: Row[], field: string, measure = "net_sales") {
  const result: Record<string, number> = {};
  for (const r of rows) {
    const k = String(r[field]);
    result[k] = (result[k] ?? 0) + Number(r[measure]);
  }
  return Object.entries(result)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => ({ name, value }));
}
