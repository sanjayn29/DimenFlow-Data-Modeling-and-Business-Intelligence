import { useState, useMemo, useEffect } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { tables, type Row } from "./data";
import { Table } from "./ui";
const records: Record<string, Row[]> = {
  ...tables,
  fact_inventory: tables.fact_sales.slice(0, 15).map((r) => ({
    product_key: r.product_key,
    date_key: r.date_key,
    store_key: r.store_key,
    balance: 30 + Number(r.product_key),
  })),
};
function Canvas() {
  const [mode, m] = useState("Star"),
    [selected, s] = useState("fact_sales"),
    [reset, r] = useState(0),
    flow = useReactFlow();
  const model = useMemo(() => {
    const data = { ...records },
      pairs = Object.keys(tables)
        .slice(1)
        .map((k) => ["fact_sales", k]);
    if (mode === "Snowflake") {
      const cats = [...new Set(data.dim_product.map((r) => r.category))];
      data.dim_category = cats.map((category, i) => ({
        category_key: i + 1,
        category,
      }));
      data.dim_subcategory = data.dim_product.map((r, i) => ({
        subcategory_key: i + 1,
        subcategory: r.product + " range",
        category_key: cats.indexOf(r.category) + 1,
      }));
      data.dim_product = data.dim_product.map((r, i) => ({
        product_key: r.product_key,
        product: r.product,
        subcategory_key: i + 1,
      }));
      data.dim_state = ["Tamil Nadu", "Karnataka", "Kerala"].map(
        (state, i) => ({ state_key: i + 1, state }),
      );
      data.dim_city = data.dim_store.map((r) => ({
        city_key: r.store_key,
        city: r.city,
        state_key: r.city === "Kochi" ? 3 : r.city === "Bengaluru" ? 2 : 1,
      }));
      data.dim_store = data.dim_store.map((r) => ({
        store_key: r.store_key,
        store: r.store,
        city_key: r.store_key,
      }));
      pairs.push(
        ["dim_product", "dim_subcategory"],
        ["dim_subcategory", "dim_category"],
        ["dim_store", "dim_city"],
        ["dim_city", "dim_state"],
      );
    }
    if (mode === "Constellation")
      pairs.push(
        ...["dim_product", "dim_date", "dim_store"].map((k) => [
          "fact_inventory",
          k,
        ]),
      );
    const pos: Record<string, number[]> = {
      fact_sales: [260, 150],
      dim_product: [30, 15],
      dim_customer: [260, -65],
      dim_date: [490, 15],
      dim_store: [35, 290],
      dim_promotion: [490, 290],
      dim_subcategory: [-195, 15],
      dim_category: [-420, 15],
      dim_city: [-195, 290],
      dim_state: [-420, 290],
      fact_inventory: [255, 380],
    };
    const nodes = [...new Set(pairs.flat())].map((id) => ({
      id,
      position: { x: pos[id][0], y: pos[id][1] },
      style: {
        borderColor: id.startsWith("fact") ? "#73a3df" : "#b096dc",
        borderRadius: 8,
        width: 166,
        background: id.startsWith("fact") ? "#edf4ff" : "#f7f1ff",
        textAlign: "left" as const,
      },
      data: {
        label: (
          <div>
            <b>{id}</b>
            <hr />
            {Object.keys(data[id][0])
              .slice(0, 3)
              .map((k, i) => (
                <small style={{ display: "block" }} key={k}>
                  {k.endsWith("key") || k === "sales_line_id"
                    ? i === 0 && id !== "fact_inventory"
                      ? "PK · "
                      : "FK · "
                    : ""}
                  {k}
                </small>
              ))}
          </div>
        ),
      },
    }));
    return { nodes, pairs, data };
  }, [mode]);
  const [nodes, set, onChange] = useNodesState(model.nodes);
  useEffect(() => {
    set(model.nodes);
    const t = setTimeout(
      () => flow.fitView({ duration: 350, padding: 0.15 }),
      50,
    );
    return () => clearTimeout(t);
  }, [model, reset, flow, set]);
  const pair =
      model.pairs.find(([, k]) => k === selected) ??
      model.pairs.find(([k]) => k === selected) ??
      model.pairs[0],
    key = pair[1].slice(4) + "_key";
  return (
    <>
      <div className="tabs">
        {["Star", "Snowflake", "Constellation"].map((k) => (
          <button
            className={mode === k ? "chosen" : ""}
            onClick={() => {
              m(k);
              s("fact_sales");
            }}
            key={k}
          >
            {k} schema
          </button>
        ))}
      </div>
      <p className="note">
        {mode === "Star"
          ? "Wide dimensions keep joins simple but repeat descriptive values."
          : mode === "Snowflake"
            ? "Separate lookup tables reduce repeated descriptions and add joins."
            : "Shared dimensions support cross-process comparisons at a compatible grain."}
      </p>
      <div className="panel">
        <div className="controls">
          <button onClick={() => r(reset + 1)}>Reset layout</button>
          <small>
            Drag tables to arrange them. Select a table to inspect its records.
          </small>
        </div>
        <div className="flow">
          <ReactFlow
            nodes={nodes}
            edges={model.pairs.map(([source, target]) => ({
              id: source + target,
              source,
              target,
              animated: true,
              style: {
                stroke:
                  source === selected || target === selected
                    ? "#8259df"
                    : "#aaa2bd",
                strokeWidth: 2,
              },
            }))}
            onNodesChange={onChange}
            onNodeClick={(_, n) => s(n.id)}
            fitView
            minZoom={0.2}
          >
            <Background />
            <Controls />
          </ReactFlow>
        </div>
      </div>
      <pre>
        {"SELECT * FROM " +
          pair[0] +
          "\nJOIN " +
          pair[1] +
          " USING (" +
          key +
          ");"}
      </pre>
      <Table title={selected} rows={model.data[selected] ?? []} />
    </>
  );
}
export function Schema() {
  return (
    <ReactFlowProvider>
      <Canvas />
    </ReactFlowProvider>
  );
}
