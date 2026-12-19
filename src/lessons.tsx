import { useState } from "react";
import { Table, Select, Playback } from "./ui";
import { tables, joined, raw, group, type Row } from "./data";
const scds = [
  "Retain original",
  "Overwrite",
  "Add new row",
  "Add new attribute",
  "Mini-dimension",
  "Mini-dimension with current profile",
  "Hybrid dimension",
  "Dual current and historical reporting",
];
const scdNotes = [
  "Keep the first city for the lifetime of the customer.",
  "Replace the city. Earlier reports now see the new value.",
  "Expire the old version and issue a new surrogate key.",
  "Store the previous city alongside the current city.",
  "Move changing attributes into profiles referenced by each sale.",
  "Keep each sale’s profile and a current profile key on the customer.",
  "Keep dated versions and update the current city on every version.",
  "Join by surrogate key for historical city, or durable key and current flag for today’s city.",
];
function SCD() {
  const [type, t] = useState(2),
    [city, c] = useState("Chennai"),
    [applied, a] = useState(""),
    [compare, co] = useState(false);
  const base = {
      customer_key: 101,
      durable_key: "C12",
      customer: "Meera Rao",
      city: "Vellore",
    },
    changed = !!applied,
    version = [2, 6, 7].includes(type),
    mini = type === 4 || type === 5;
  const rows: Row[] = mini
    ? [
        {
          customer_key: 101,
          durable_key: "C12",
          customer: base.customer,
          ...(type === 5 ? { current_profile_key: changed ? 2 : 1 } : {}),
        },
      ]
    : version
      ? [
          {
            ...base,
            start: "2025-01-01",
            end: changed ? "2025-06-30" : "Open",
            current: changed ? "No" : "Yes",
            ...(type === 6 ? { current_city: applied || base.city } : {}),
          },
          ...(changed
            ? [
                {
                  ...base,
                  customer_key: 102,
                  city: applied,
                  start: "2025-07-01",
                  end: "Open",
                  current: "Yes",
                  ...(type === 6 ? { current_city: applied } : {}),
                },
              ]
            : []),
        ]
      : [
          {
            ...base,
            city: type === 0 ? base.city : applied || base.city,
            ...(type === 3 ? { previous_city: changed ? base.city : "—" } : {}),
          },
        ];
  return (
    <>
      <Table title="Original customer record" rows={[base]} />
      <div className="panel">
        <Select
          label="Change strategy"
          value={"Type " + type + " · " + scds[type]}
          values={scds.map((name, i) => "Type " + i + " · " + name)}
          set={(k) => {
            t(Number(k.split(" ")[1]));
            a("");
          }}
        />
        <label>
          New city
          <input
            value={city}
            maxLength={64}
            onChange={(e) => c(e.target.value)}
          />
        </label>
        <div className="controls">
          <button
            disabled={!city.trim() || city.trim() === base.city}
            onClick={() => a(city.trim())}
          >
            Apply Change
          </button>

          <button onClick={() => co(!compare)}>Compare all types</button>
        </div>
        <p className="note">
          Type {type} · {scdNotes[type]}
        </p>
      </div>
      {city.trim() && city.trim() !== base.city && (
        <Playback
          step={changed ? 1 : 0}
          set={(n) => a(n ? city.trim() : "")}
          max={1}
        />
      )}
      {type === 7 && changed && (
        <Table
          title="Dual reporting · same June sale"
          rows={[
            {
              order_id: 1001,
              surrogate_key: 101,
              historical_city: base.city,
              durable_key: base.durable_key,
              current_city: applied,
            },
          ]}
        />
      )}
      <Table
        title={changed ? "After change · July 1" : "Current dimension"}
        rows={rows}
      />
      {mini && (
        <Table
          title="Customer profile dimension"
          rows={[
            { profile_key: 1, city: "Vellore" },
            ...(changed ? [{ profile_key: 2, city: applied }] : []),
          ]}
        />
      )}
      <Table
        title="Sales references"
        rows={(changed ? [0, 1] : [0]).map((i) => ({
          sale: i ? "July sale" : "June sale",
          customer_key: version && i ? 102 : 101,
          ...(mini ? { profile_key: i + 1 } : {}),
          ...(type === 7 ? { durable_key: "C12" } : {}),
        }))}
      />
      {compare && (
        <Table
          title="Eight change strategies"
          rows={scds.map((name, i) => ({
            type: i,
            name,
            behavior: scdNotes[i],
          }))}
        />
      )}
    </>
  );
}
const facts = [
  "Transaction",
  "Periodic snapshot",
  "Accumulating snapshot",
  "Factless",
  "Aggregate",
  "Consolidated",
  "Additive",
  "Semi-additive",
  "Non-additive",
];
function Facts() {
  const [kind, k] = useState(0),
    [step, s] = useState(0);
  const notes = [
    "One row per sales line. Append a transaction to record a new sale.",
    "One row per day. Sum the transactions recorded during each day.",
    "One row per order. Fill in milestone dates as the same order progresses.",
    "One row per student and attendance date. Count rows to measure attendance.",
    "One row per month. Group sales lines before summing revenue.",
    "One row per product, store and date. Aggregate sales to inventory grain before combining measures.",
    "Sales and quantities can be added across dates and products.",
    "Inventory is a balance. Use the last balance for the period.",
    "Divide total profit by total revenue to calculate the combined margin.",
  ];
  const lines = joined.slice(0, kind === 0 ? 4 + step : 4),
    demo = lines.map((r) => ({
      line: r.sales_line_id,
      date: r.date,
      product: r.product,
      quantity: r.quantity,
      revenue: r.net_sales,
    }));
  let rows: Row[] = demo;
  if (kind === 1 || kind === 4)
    rows = step
      ? group(
          joined.map((r) => ({
            ...r,
            period: String(r.date).slice(0, kind === 1 ? 10 : 7),
          })),
          "period",
        )
      : joined.map((r) => ({
          line: r.sales_line_id,
          date: r.date,
          revenue: r.net_sales,
        }));
  if (kind === 2)
    rows = [
      Object.fromEntries(
        ["order_id", "ordered", "paid", "shipped", "delivered"].map((v, i) => [
          v,
          i === 0 ? 1001 : i <= step + 1 ? "2025-01-0" + i : "Pending",
        ]),
      ),
    ];
  if (kind === 3)
    rows = ["Meera", "Dev", "Kavya", "Asha"]
      .slice(0, step + 1)
      .map((student) => ({ student, date: "2025-01-01" }));
  if (kind === 5) {
    const r = joined[0];
    rows = [
      {
        product: r.product,
        store: r.store,
        date: r.date,
        ...(step
          ? {
              sales: joined
                .filter(
                  (x) =>
                    x.product === r.product &&
                    x.store === r.store &&
                    x.date === r.date,
                )
                .reduce((a, x) => a + Number(x.net_sales), 0),
            }
          : {}),
        closing_inventory: 50,
      },
    ];
  }
  if (kind === 6 && step)
    rows = [
      {
        quantity: lines.reduce((a, r) => a + Number(r.quantity), 0),
        revenue: lines.reduce((a, r) => a + Number(r.net_sales), 0),
      },
    ];
  if (kind === 7)
    rows = step
      ? [{ period: "January", closing_inventory: 38 }]
      : [
          { date: "Jan 1", balance: 50 },
          { date: "Jan 31", balance: 38 },
        ];
  if (kind === 8) {
    const base = [
      { profit: 50, revenue: 100 },
      { profit: 20, revenue: 400 },
    ];
    const measures = step
      ? [
          base.reduce(
            (a, r) => ({
              profit: a.profit + r.profit,
              revenue: a.revenue + r.revenue,
            }),
            { profit: 0, revenue: 0 },
          ),
        ]
      : base;
    rows = measures.map((r) => ({
      ...r,
      margin: (100 * r.profit) / r.revenue + "%",
    }));
  }
  return (
    <>
      <Select
        label="Fact table or measure"
        values={facts}
        value={facts[kind]}
        set={(v) => {
          k(facts.indexOf(v));
          s(0);
        }}
      />
      <p className="note">{notes[kind]}</p>
      <Table title={facts[kind] + " example"} rows={rows} />
      <Playback step={step} set={s} max={[0, 2, 3].includes(kind) ? 3 : 1} />
      {kind === 0 && (
        <button
          className="primary"
          disabled={step === 3}
          onClick={() => s(step + 1)}
        >
          Add sales transaction
        </button>
      )}
    </>
  );
}
function Modeling() {
  const [step, s] = useState(0);
  return (
    <>
      <div className="panel">
        <h3>
          {
            [
              "1. Select the business process",
              "2. Declare the grain",
              "3. Identify dimensions",
              "4. Identify facts",
            ][step]
          }
        </h3>
        <p>
          {
            [
              "Model retail checkout sales. Each source row describes a product purchased.",
              "One fact row represents one sales transaction line item.",
              "Product, customer, store, promotion and date describe the sale.",
              "Keys link measurements to their context. Net sales equal gross sales less discounts.",
            ][step]
          }
        </p>
        <Playback step={step} set={s} max={3} />
        <button onClick={() => s(step === 3 ? 0 : 3)}>
          {step === 3 ? "Show raw data" : "Transform Data"}
        </button>
      </div>
      {step < 3 && <Table title="Raw retail sales" rows={raw.slice(0, 8)} />}{" "}
      {step === 3 && (
        <Table
          title="Sales facts · measurements"
          rows={tables.fact_sales.slice(0, 8)}
        />
      )}{" "}
      {step >= 2 &&
        Object.keys(tables)
          .slice(1)
          .map((k) => (
            <Table
              key={k}
              title={k + " · description"}
              rows={tables[k].slice(0, 3)}
            />
          ))}
    </>
  );
}
const dimensions = [
  "Dimension structure",
  "Primary and foreign keys",
  "Natural and surrogate keys",
  "Durable keys",
  "Degenerate dimensions",
  "Junk dimensions",
  "Role-playing dates",
  "Calendar dates",
  "Snowflaked dimensions",
  "Outrigger dimensions",
];
function Dimensions() {
  const [kind, k] = useState(0),
    [selected, s] = useState(0),
    [step, a] = useState(0);
  const notes = [
    "Descriptions give context to numerical facts.",
    "Select a fact row to follow its product foreign key.",
    "A stable source code identifies the product. The warehouse generates its own integer key.",
    "A durable identifier links multiple versions of the same customer.",
    "The order number lives directly in the sales fact without its own dimension.",
    "Group low-cardinality flags into one dimension row per combination.",
    "Three foreign keys can reference different rows of one date dimension.",
    "A calendar dimension stores useful date attributes once.",
    "Move repeated category descriptions into a separate lookup.",
    "A customer dimension may reference a separate profile dimension.",
  ];
  let rows: Row[] = tables.dim_product.slice(0, step ? 5 : 4);
  if (kind === 1)
    rows = selected
      ? [tables.dim_product.find((r) => r.product_key === selected)!]
      : [{ product_key: 0, product: "Unknown", category: "Unknown" }];
  if (kind === 2)
    rows = rows.map((r) => ({ ...r, source_code: "SKU-" + r.product_key }));
  if (kind === 3)
    rows = (step ? [1, 2] : [1]).map((i) => ({
      customer_key: i,
      durable_key: "C12",
      city: i === 1 ? "Vellore" : "Chennai",
    }));
  if (kind === 4)
    rows = tables.fact_sales.slice(0, step ? 6 : 3).map((r) => ({
      line: r.sales_line_id,
      order_id: r.order_id,
      quantity: r.quantity,
    }));
  if (kind === 5)
    rows = Array.from({ length: step ? 4 : 2 }, (_, i) => ({
      flag_key: i + 1,
      gift: i % 2 ? "Yes" : "No",
      online: i > 1 ? "Yes" : "No",
    }));
  if (kind === 6)
    rows = [
      {
        order_id: 1001,
        order_date_key: 1,
        ship_date_key: step ? 2 : "Pending",
        delivery_date_key: step ? 3 : "Pending",
      },
    ];
  if (kind === 7)
    rows = tables.dim_date.slice(0, step ? 6 : 3).map((r) => ({
      ...r,
      year: String(r.date).slice(0, 4),
      month: String(r.date).slice(5, 7),
    }));
  if (kind === 8 && step)
    rows = rows.map((r) => ({
      product_key: r.product_key,
      product: r.product,
      category_key:
        tables.dim_product.findIndex((x) => x.category === r.category) + 1,
    }));
  if (kind === 9)
    rows = [{ customer_key: 1, customer: "Meera", profile_key: step ? 2 : 1 }];
  return (
    <>
      <Select
        label="Dimension concept"
        values={dimensions}
        value={dimensions[kind]}
        set={(v) => {
          k(dimensions.indexOf(v));
          a(0);
        }}
      />
      <p className="note">{notes[kind]}</p>
      {kind === 1 && (
        <Table
          title="Select a sales fact"
          rows={[
            { sales_line_id: 0, product_key: 0 },
            ...tables.fact_sales.slice(0, 4).map((r) => ({
              sales_line_id: r.sales_line_id,
              product_key: r.product_key,
            })),
          ]}
          onPick={(r) => s(Number(r.product_key))}
        />
      )}
      <Table
        title={kind === 1 ? "Referenced dimension record" : dimensions[kind]}
        rows={rows}
      />
      {kind === 6 && (
        <Table
          title="Shared date dimension"
          rows={tables.dim_date.slice(0, 3)}
        />
      )}{" "}
      {kind === 8 && step > 0 && (
        <Table
          title="Category lookup"
          rows={[...new Set(tables.dim_product.map((r) => r.category))].map(
            (category) => ({
              category_key:
                tables.dim_product.findIndex((r) => r.category === category) +
                1,
              category,
            }),
          )}
        />
      )}{" "}
      {kind === 9 && (
        <Table
          title="Profile dimension"
          rows={[
            { profile_key: 1, tier: "Standard" },
            { profile_key: 2, tier: "Premium" },
          ]}
        />
      )}{" "}
      {kind !== 1 && <Playback step={step} set={a} max={1} />}
    </>
  );
}
function Conformed() {
  const [city, c] = useState(String(joined[0].city));
  const sample = joined.filter(
      (r) => r.city === city && String(r.date).startsWith("2025-01"),
    ),
    sales = group(sample, "product"),
    inventory = sample
      .filter((r, i, a) => a.findIndex((x) => x.product === r.product) === i)
      .map((r) => ({
        product: r.product,
        closing_stock: 20 + Number(r.product_key),
      }));
  return (
    <>
      <Table
        title="Business process bus matrix"
        rows={["Sales", "Inventory"].map((process) => ({
          process,
          Product: "Shared",
          Store: "Shared",
          Date: "Shared",
        }))}
      />
      <Select
        label="Store city · January"
        values={[...new Set(joined.map((r) => String(r.city)))]}
        value={city}
        set={c}
      />
      <p className="note">
        Drill across by summarizing sales and month-end stock independently,
        then matching product and store. Conformed facts use the same definition
        and units in every process.
      </p>
      <Table
        title="January comparison"
        rows={sales.map((r) => ({
          product: r.name,
          store: city,
          net_sales: r.value,
          month_end_stock:
            inventory.find((i) => i.product === r.name)?.closing_stock ?? 0,
        }))}
      />
    </>
  );
}
const modes = [
  "Fixed depth",
  "Slightly ragged",
  "Ragged",
  "Multiple hierarchies",
];
function Hierarchy() {
  const [mode, m] = useState(modes[0]),
    [branch, b] = useState("Calendar"),
    [path, p] = useState<string[]>([]);
  const data = joined.map((r) => {
    const month = String(r.date).slice(0, 7),
      levels =
        mode === "Fixed depth"
          ? [
              "2025",
              "Q" + Math.ceil(Number(month.slice(5)) / 3),
              month,
              String(r.date),
            ]
          : mode === "Slightly ragged"
            ? [
                "India",
                ...(r.city === "Chennai"
                  ? []
                  : [
                      r.city === "Kochi"
                        ? "Kerala"
                        : r.city === "Bengaluru"
                          ? "Karnataka"
                          : "Tamil Nadu",
                    ]),
                String(r.city),
                String(r.store),
              ]
            : mode === "Ragged"
              ? [
                  "CEO",
                  ...(Number(r.store_key) % 2 ? ["Manager"] : []),
                  ...(Number(r.product_key) % 2 ? ["Team lead"] : []),
                  String(r.customer),
                ]
              : branch === "Calendar"
                ? ["2025", month, String(r.date)]
                : [String(r.category), String(r.product)];
    return { r, levels };
  });
  const active = data.filter((d) => path.every((k, i) => d.levels[i] === k)),
    children = [
      ...new Set(active.map((d) => d.levels[path.length]).filter(Boolean)),
    ];
  return (
    <>
      <Select
        label="Hierarchy"
        value={mode}
        values={modes}
        set={(v) => {
          m(v);
          p([]);
        }}
      />
      {mode === modes[3] && (
        <Select
          label="Reporting path"
          value={branch}
          values={["Calendar", "Product"]}
          set={(v) => {
            b(v);
            p([]);
          }}
        />
      )}
      <div className="panel">
        <h3>Retail sales hierarchy</h3>
        {path.map((k, i) => (
          <div className="tree" style={{ marginLeft: 12 * i }} key={i}>
            <button onClick={() => p(path.slice(0, i))}>▾ {k}</button>
          </div>
        ))}
        {children.map((k) => (
          <div
            className="tree"
            style={{ marginLeft: 12 * path.length }}
            key={k}
          >
            <button onClick={() => p([...path, k])}>▸ {k}</button>
          </div>
        ))}
      </div>
      <Table
        title="Selected level"
        rows={[
          {
            level: path.at(-1) ?? "All retail",
            lines: active.length,
            revenue: active.reduce((a, d) => a + Number(d.r.net_sales), 0),
          },
        ]}
      />
    </>
  );
}
const advanced = [
  [
    "Bridge tables",
    "Split one ₹1,000 sale across two members using weights that sum to one.",
  ],
  [
    "Multivalued dimensions",
    "A purchase can belong to several customer interests.",
  ],
  ["Fact table surrogate keys", "Give each line its own warehouse identifier."],
  [
    "Header and line item facts",
    "The header describes the order and the lines record individual products.",
  ],
  ["Allocated facts", "Allocate ₹100 freight in proportion to line revenue."],
  [
    "Late-arriving facts",
    "Resolve a delayed transaction against the dimension version active on its sale date.",
  ],
  [
    "Late-arriving dimensions",
    "Fill in an inferred member when its description arrives.",
  ],
  ["Mini-dimensions", "Attach a compact profile to the sale."],
  [
    "Audit dimensions",
    "Reference a load batch to trace a fact back to its source.",
  ],
  [
    "Special-purpose schemas",
    "Summarize basket pairs to study products bought together.",
  ],
];
function Advanced() {
  const [idx, k] = useState(0),
    [step, s] = useState(0);
  const samples: Row[][] = [
    [
      { member: "Retail", weight: 0.6, allocated_sales: 600 },
      { member: "Online", weight: 0.4, allocated_sales: 400 },
    ],
    [
      { sale: 1, interest: "Travel" },
      { sale: 1, interest: "Technology" },
    ],
    [
      { fact_key: 101, order: 12, line: 1 },
      { fact_key: 102, order: 12, line: 2 },
    ],
    [
      { order: 12, line: 1, product: "Mouse", sales: 600 },
      { order: 12, line: 2, product: "Mug", sales: 400 },
    ],
    [
      { line: 1, revenue: 600, freight: 60 },
      { line: 2, revenue: 400, freight: 40 },
    ],
    [
      {
        sale_date: "2025-01-02",
        load_date: "2025-04-01",
        historical_customer_key: 101,
      },
    ],
    [{ customer_key: 12, customer: "Meera Rao" }],
    [{ sale: 1, profile_key: 3, profile: "Student" }],
    [{ sale: 1, audit_key: 21, batch: "Retail January" }],
    [{ product_a: "Mouse", product_b: "Mug", basket_count: 1 }],
  ];
  const original: Row[][] = [
    [{ sale: 1, amount: 1000 }],
    [{ sale: 1, interests: "Travel, Technology" }],
    [
      { order: 12, line: 1 },
      { order: 12, line: 2 },
    ],
    [{ order: 12, total: 1000 }],
    [{ order: 12, total_freight: 100 }],
    [{ sale_date: "2025-01-02", customer: "C12" }],
    [{ customer_key: 12, customer: "Pending" }],
    [{ sale: 1, life_stage: "Student" }],
    [{ sale: 1, source: "January extract" }],
    [
      { order: 12, product: "Mouse" },
      { order: 12, product: "Mug" },
    ],
  ];
  return (
    <>
      <Select
        label="Technique"
        values={advanced.map((r) => r[0])}
        value={advanced[idx][0]}
        set={(v) => {
          k(advanced.findIndex((r) => r[0] === v));
          s(0);
        }}
      />
      <p className="note">{advanced[idx][1]}</p>
      <Table
        title={step ? "Modeled records" : "Source records"}
        rows={(step ? samples : original)[idx]}
      />
      <Playback step={step} set={s} max={1} />
    </>
  );
}
export function Lesson({ page }: { page: number }) {
  const Component = (
    {
      1: Modeling,
      2: Facts,
      3: Dimensions,
      5: Conformed,
      6: SCD,
      7: Hierarchy,
      9: Advanced,
    } as Record<number, typeof Facts>
  )[page];
  return <Component />;
}
