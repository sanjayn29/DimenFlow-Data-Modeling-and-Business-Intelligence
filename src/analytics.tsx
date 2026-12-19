import { useEffect, useState, useMemo } from "react";
import retailCsv from "./data/retail-sales.csv?raw";
import wasm from "sql.js/dist/sql-wasm.wasm?url";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Cube } from "./visuals";
import {
  joined,
  tables,
  buildWarehouse,
  group,
  money,
  categories,
  stores,
  type Row,
} from "./data";
import { Table, Select, Playback } from "./ui";
const engine = import("sql.js").then(({default:initSqlJs})=>initSqlJs({locateFile:()=>wasm}));
async function loadDatabase(warehouse = tables) {
  const SQL = await engine;
  const db = new SQL.Database();
  db.run("PRAGMA foreign_keys=ON");
  for (const [name, rows] of Object.entries(warehouse).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const cols = Object.keys(rows[0]);
    db.run(
      "CREATE TABLE " +
        name +
        " (" +
        cols
          .map(
            (k) =>
              k +
              " " +
              (typeof rows[0][k] === "number" ? "INTEGER" : "TEXT") +
              (k === cols[0]
                ? " PRIMARY KEY"
                : name === "fact_sales" && k.endsWith("_key")
                  ? " REFERENCES dim_" + k.slice(0, -4) + "(" + k + ")"
                  : " NOT NULL"),
          )
          .join(",") +
        ")",
    );
    const st = db.prepare(
      "INSERT INTO " + name + " VALUES (" + cols.map(() => "?").join(",") + ")",
    );
    for (const row of rows) st.run(cols.map((k) => row[k]));
    st.free();
  }
  db.run("PRAGMA query_only=ON");
  return db;
}
let dbPromise: ReturnType<typeof loadDatabase> | undefined;
async function query(sql: string) {
  if (!/^\s*select\b/i.test(sql))
    throw Error("Begin your read-only query with SELECT.");
  const db = await (dbPromise ??= loadDatabase()),
    it = db.iterateStatements(sql);
  try {
    const first = it.next();
    if (first.done) return [];
    const st = first.value,
      rows: Row[] = [];
    while (st.step()) rows.push(st.getAsObject() as Row);
    if (!it.next().done) throw Error("Run one SELECT statement at a time.");
    return rows;
  } finally {
    while (!it.next().done) {
      /* Release any remaining prepared statements. */
    }
  }
}
const from =
  " FROM fact_sales JOIN dim_product USING(product_key) JOIN dim_date USING(date_key) JOIN dim_store USING(store_key)";
const queries: Record<string, string> = {
  "Total Sales": "SELECT SUM(net_sales) AS revenue FROM fact_sales",
  "Monthly Sales":
    "SELECT substr(date,1,7) AS month, SUM(net_sales) AS revenue" +
    from +
    " GROUP BY month",
  "Category-wise Revenue":
    "SELECT category, SUM(net_sales) AS revenue" + from + " GROUP BY category",
  "Top Five Products":
    "SELECT product, SUM(quantity) AS units" +
    from +
    " GROUP BY product ORDER BY units DESC LIMIT 5",
  "Store-wise Profit":
    "SELECT city, SUM(profit) AS profit" + from + " GROUP BY city",
  "Fact and Dimension JOIN":
    "SELECT order_id, product, quantity, net_sales" + from + " LIMIT 20",
  "GROUP BY":
    "SELECT promotion_key, COUNT(*) AS lines FROM fact_sales GROUP BY promotion_key",
  "Aggregate Functions":
    "SELECT MIN(net_sales), MAX(net_sales), AVG(net_sales) FROM fact_sales",
  "Drill-Down":
    "SELECT date, SUM(net_sales) AS sales" + from + " GROUP BY date",
  "Roll-Up":
    "SELECT substr(date,1,4) AS year, SUM(net_sales) AS sales" +
    from +
    " GROUP BY year",
};
export function Sql() {
  const [preset, p] = useState("Total Sales"),
    [sql, s] = useState(queries[preset]),
    [rows, r] = useState<Row[]>([]),
    [msg, m] = useState(""),
    [err, e] = useState("");
  async function run() {
    try {
      e("");
      const start = performance.now();
      r(await query(sql));
      m("Executed in " + (performance.now() - start).toFixed(1) + " ms");
    } catch (reason) {
      e(String(reason));
      r([]);
      m("");
    }
  }
  return (
    <>
      <div className="panel">
        <Select
          label="Query examples"
          value={preset}
          values={Object.keys(queries)}
          set={(k) => {
            p(k);
            s(queries[k]);
            m("");
            e("");
            r([]);
          }}
        />
        <textarea
          aria-label="SQL editor"
          spellCheck={false}
          value={sql}
          onChange={(v) => s(v.target.value)}
        />
        <div className="controls">
          <button onClick={run}>Run Query</button>
          <button onClick={() => s(queries[preset])}>Reset Query</button>
          <button
            onClick={() =>
              navigator.clipboard
                .writeText(sql)
                .then(() => m("Query copied"))
                .catch(() => e("Clipboard unavailable"))
            }
          >
            Copy Query
          </button>
          <small>{msg}</small>
        </div>
        <p className="error">{err}</p>
      </div>
      <Table rows={rows} title="Query results" />
    </>
  );
}
function Chart({
  data,
  title,
}: {
  data: { name: string; value: number }[];
  title: string;
}) {
  return (
    <div className="panel">
      <h3>{title}</h3>
      <ResponsiveContainer width="100%" height={190}>
        <BarChart data={data}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
          <YAxis width={53} tick={{ fontSize: 10 }} />
          <Tooltip />
          <Bar dataKey="value" fill="#8663df" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
const ops = [
  "Roll-Up",
  "Drill-Down",
  "Slice",
  "Dice",
  "Pivot",
  "Drill-Through",
];
export function Olap() {
  const [op, o] = useState(ops[0]),
    [level, l] = useState(0),
    [cat, c] = useState(categories[0]),
    [city, ci] = useState(stores[0]),
    [sample, sa] = useState(false),
    [rows, r] = useState<Row[]>([]),
    [err, e] = useState("");
  const field =
    op === "Roll-Up"
      ? level
        ? "substr(date,1,4)"
        : "substr(date,1,7)"
      : op === "Drill-Down"
        ? [
            "substr(date,1,4)",
            "substr(date,1,4)||'-Q'||CAST((CAST(substr(date,6,2) AS INTEGER)+2)/3 AS INTEGER)",
            "substr(date,1,7)",
            "date",
          ][level]
        : "category";
  const sql =
    op === "Drill-Through" && level
      ? "SELECT sales_line_id, order_id, product, city, net_sales" +
        from +
        " WHERE category='" +
        cat +
        "'"
      : op === "Pivot"
        ? "SELECT " +
          (level ? "city" : "category") +
          ", " +
          (level ? categories : stores)
            .map(
              (k) =>
                "SUM(CASE WHEN " +
                (level ? "category" : "city") +
                "='" +
                k +
                "' THEN net_sales ELSE 0 END) AS [" +
                k +
                "]",
            )
            .join(", ") +
          from +
          " GROUP BY " +
          (level ? "city" : "category")
        : "SELECT " +
          field +
          " AS label, SUM(net_sales) AS revenue" +
          from +
          (level && (op === "Slice" || op === "Dice")
            ? " WHERE category " +
              (op === "Dice"
                ? "IN ('" +
                  cat +
                  "','" +
                  categories[(categories.indexOf(cat) + 1) % 4] +
                  "') AND city IN ('" +
                  city +
                  "','" +
                  stores[(stores.indexOf(city) + 1) % 5] +
                  "')"
                : "= '" + cat + "'")
            : "") +
          " GROUP BY label ORDER BY label";
  useEffect(() => {
    let live = true;
    query(sql)
      .then((rows) => {
        if (live) {
          r(rows);
          e("");
        }
      })
      .catch((v) => {
        if (live) e(String(v));
      });
    return () => {
      live = false;
    };
  }, [sql]);
  return (
    <>
      <div className="panel">
        <div className="cubeview">
          <Cube active={level > 0} />
          <div>
            <h3>Retail sales cube</h3>
            <p>
              Each cell contains sales for a product, a location, and a time
              period.
            </p>
          </div>
        </div>
        <div className="tabs">
          {ops.map((k) => (
            <button
              key={k}
              className={op === k ? "chosen" : ""}
              onClick={() => {
                o(k);
                l(0);
              }}
            >
              {k}
            </button>
          ))}
        </div>
        <p>
          {
            [
              "Combine months into a yearly total.",
              "Expand a year into quarters, months, and individual days.",
              "Keep only the selected product category.",
              "Compare two adjacent categories across two cities.",
              "Exchange row and column dimensions.",
              "Inspect the sales lines behind the selected category total.",
            ][ops.indexOf(op)]
          }
        </p>
        {["Slice", "Dice", "Drill-Through"].includes(op) && (
          <Select label="Category" value={cat} set={c} values={categories} />
        )}{" "}
        {op === "Dice" && (
          <Select label="City" value={city} set={ci} values={stores} />
        )}
        <Playback step={level} set={l} max={op === "Drill-Down" ? 3 : 1} />
        <button onClick={() => sa(!sample)}>Sample Data</button>
      </div>
      {sample && <Table rows={joined} title="Source transactions" />}
      <pre>{sql}</pre>
      {err}
      <Table rows={rows} title="Analysis results" />
      <Chart
        title="Sales by result"
        data={rows.map((row) => ({
          name: String(Object.values(row)[0]),
          value: Number(
            row.revenue ??
              row.net_sales ??
              Object.values(row)
                .slice(1)
                .reduce<number>((a, b) => a + Number(b), 0),
          ),
        }))}
      />
    </>
  );
}
function Dashboard() {
  const labels = ["Date", "Category", "Store", "Customer"];
  const fields = ["date", "category", "city", "customer"];
  const data = joined.map(
    (r) => ({ ...r, month: String(r.date).slice(0, 7) }) as Row,
  );
  const [filters, f] = useState(["All", "All", "All", "All"]);
  const rows = data.filter((r) =>
    fields.every((k, i) => filters[i] === "All" || filters[i] === r[k]),
  );
  const sum = (k: string) => rows.reduce((a, r) => a + Number(r[k]), 0);
  return (
    <>
      <div className="panel">
        {fields.map((k, i) => (
          <Select
            key={k}
            label={labels[i]}
            values={[
              "All",
              ...[...new Set(data.map((r) => String(r[k])))].sort(),
            ]}
            value={filters[i]}
            set={(v) => f(filters.map((x, j) => (j === i ? v : x)))}
          />
        ))}
      </div>
      <div className="metrics">
        {Object.entries({
          Revenue: money(sum("net_sales")),
          Profit: money(sum("profit")),
          Orders: new Set(rows.map((r) => r.order_id)).size,
          Quantity: sum("quantity"),
          "Profit margin":
            ((100 * sum("profit")) / (sum("net_sales") || 1)).toFixed(1) + "%",
        }).map(([k, v]) => (
          <div key={k} className="metric">
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      {["month", "category", "city", "product"].map((k, i) => (
        <Chart
          key={k}
          title={
            [
              "Monthly sales trend",
              "Category-wise sales",
              "Store-wise revenue",
              "Top-selling products · units",
            ][i]
          }
          data={
            i === 3
              ? group(rows, k, "quantity")
                  .sort((a, b) => b.value - a.value)
                  .slice(0, 5)
              : group(rows, k)
          }
        />
      ))}
    </>
  );
}
export function Retail() {
  const [tab, t] = useState("ETL playground"),
    [step, s] = useState(0),
    [table, tb] = useState("fact_sales");
  const stages = [
    "Load sample CSV",
    "Identify duplicates",
    "Validate quantities",
    "Handle missing customers",
    "Standardize dates",
    "Generate surrogate keys",
    "Create dimensions",
    "Build sales facts",
    "Load warehouse",
  ];
  const [header, ...lines] = retailCsv.trim().split(/\r?\n/),
    fields = header.split(",");
  const csvRows = lines.map((line) =>
    Object.fromEntries(line.split(",").map((v, i) => [fields[i], v])),
  );
  const warehouse = useMemo(
    () =>
      buildWarehouse(
        retailCsv
          .trim()
          .split(/\r?\n/)
          .slice(1)
          .map((line) => {
            const [
              id,
              order,
              product,
              category,
              customer,
              store,
              city,
              date,
              qty,
              price,
              discount,
            ] = line.split(",");
            return {
              line: +id,
              order: +order,
              product,
              category,
              customer,
              store,
              city,
              date,
              qty: +qty,
              price: +price,
              discount: +discount,
            };
          }),
      ),
    [],
  );
  useEffect(() => {
    if (step === 9) {
      const previous = dbPromise;
      dbPromise = loadDatabase(warehouse.tables);
      previous?.then((db) => db.close());
    }
  }, [step, warehouse]);
  const unique = csvRows.filter(
    (r, i, a) => a.findIndex((v) => v.line === r.line) === i,
  );
  const rows: Row[] =
    step < 2
      ? csvRows
      : step === 2
        ? unique
        : step < 6
          ? unique
              .filter((r) => Number(r.qty) > 0)
              .map((r) => ({
                ...r,
                customer: r.customer || (step >= 4 ? "Unknown" : ""),
                date:
                  step >= 5 ? r.date.split("/").reverse().join("-") : r.date,
              }))
          : step === 6
            ? joined
            : step === 7
              ? warehouse.tables.dim_product
              : warehouse.tables.fact_sales;
  return (
    <>
      <div className="tabs">
        {["ETL playground", "Data warehouse", "BI dashboard", "SQL editor"].map(
          (k) => (
            <button
              key={k}
              className={k === tab ? "chosen" : ""}
              onClick={() => t(k)}
            >
              {k}
            </button>
          ),
        )}
      </div>
      {tab === "BI dashboard" ? (
        <Dashboard />
      ) : tab === "SQL editor" ? (
        <Sql />
      ) : tab === "Data warehouse" ? (
        <>
          <Select
            label="Warehouse table"
            values={Object.keys(tables)}
            value={table}
            set={tb}
          />
          <Table rows={tables[table]} />
        </>
      ) : (
        <>
          <div className="panel">
            <h3>{step ? stages[step - 1] : "Retail sales extract"}</h3>
            <p>
              Follow 502 source rows from the retail extract into the sales
              warehouse.
            </p>
            {step > 0 && (
              <p className="note">
                Input ·{" "}
                {step === 1
                  ? csvRows.length
                  : step === 2
                    ? csvRows.length
                    : step === 3
                      ? unique.length
                      : warehouse.tables.fact_sales.length}{" "}
                sales lines → Output · {rows.length}{" "}
                {step === 7 ? "product dimension records" : "records"}
              </p>
            )}
            <Playback step={step} set={s} max={9} />
            <button disabled={step === 9} onClick={() => s(step + 1)}>
              {stages[step] ?? "Warehouse loaded"}
            </button>
          </div>
          {step > 0 && <Table title={stages[step - 1]} rows={rows} />}{" "}
          {step >= 2 && (
            <Table
              title="Rejected records"
              rows={warehouse.rejected.slice(0, step === 2 ? 1 : 2)}
            />
          )}
        </>
      )}
    </>
  );
}
