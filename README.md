# DimenFlow

**Model Data. Discover Insights.**

A frontend-only teaching studio for Kimball dimensional modeling. The overview links the stages of a retail data pipeline to ten interactive learning modules. The SQL playground runs SQLite locally through SQL.js.

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. To verify the project, run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. Serve the production files in `dist/` using a static web server. With the development server on port 5173 and Google Chrome installed, run `npx playwright test tests/browser.spec.ts` for browser verification.

## Classroom walkthrough

1. Open **Dimensional Modeling** and transform retail lines into fact measures and dimension keys.
2. Open **Schema Visualizer** and switch between star, snowflake, and constellation layouts. Drag a table or select it to inspect records and a join.
3. Open **Slowly Changing Dimensions**, choose Type 2, and apply Meera’s move from Vellore to Chennai. Compare the historical and current keys.
4. Open **OLAP Operations** and advance a drill-down from year to day. The result grid and chart use the displayed SQL.
5. Open **Retail Sales Case Study** and step through the sample CSV load. Inspect rejected records, warehouse tables, filtered charts, and KPIs.
6. Open **SQL Playground** to edit and execute a single read-only SELECT against the same warehouse.

The remaining modules cover six fact table patterns, three measure types, dimension keys and roles, conformed dimensions, hierarchy traversal, and ten advanced modeling patterns. The eight SCD strategies each have a before-and-after example.

## Architecture

| File                               | Responsibility                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/main.tsx`                     | Hash navigation, theme, sidebar, overview and module selection                                  |
| `src/ui.tsx` and `src/visuals.tsx` | Paginated data grids, playback controls and instructional diagrams                              |
| `src/data.ts` and `src/data/`      | Deterministic retail generator, CSV extract, catalog, key generation and warehouse calculations |
| `src/lessons.tsx`                  | Modeling, facts, dimensions, conformance, SCD, hierarchies and advanced examples                |
| `src/schema.tsx`                   | React Flow schema layouts, relationships and record inspection                                  |
| `src/analytics.tsx`                | SQL.js initialization, ETL, OLAP, retail filters and Recharts visualizations                    |
| `tests/`                           | Data integrity checks and browser workflow verification                                         |

## Retail dataset

The bundled extract has 502 rows. One duplicate line and one negative-quantity record are rejected, leaving 500 sales lines across 250 orders, 20 products, 30 named customers, five stores, four categories and twelve months. Missing customer references resolve to the Unknown member. All monetary values are INR.

Gross sales equal quantity times unit price. Net sales deduct the discount. Profit deducts cost from net sales. Dashboard order counts use distinct order IDs, and profit margin divides total profit by total net sales.

## Scope and limitations

The warehouse and lesson edits live in browser memory. Reloading restores the sample, while theme preference persists locally. The ETL reader handles the bundled CSV format. Inventory, fulfillment milestones, advanced techniques and SCD changes use bounded classroom examples. The SQL editor accepts one SELECT at a time, and expensive queries execute on the browser thread. Local installation requires npm package access. Once built, the app serves its data and WebAssembly from the same origin.


# 👨‍💻 Author

**Sanjay N**

🚀 Freelancer

🐙 Email: sanjayn29.aiml@gmail.com

🌐 Portfolio: https://sanjayn.me

💼 LinkedIn: https://linkedin.com/in/sanjayn29

---
