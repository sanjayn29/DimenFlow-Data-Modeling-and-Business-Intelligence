import { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers3,
  LayoutDashboard,
  Workflow,
  Table2,
  PanelsTopLeft,
  Network,
  Combine,
  History,
  GitFork,
  Box,
  Shapes,
  Store,
  Terminal,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  ChevronRight,
  ArrowRight,
  Database,
  Filter,
  ChartNoAxesCombined,
  BookOpen,
  Waypoints,
  GraduationCap,
} from "lucide-react";
import { motion } from "framer-motion";
import { Diagram, HeroArt } from "./visuals";
import { Lesson } from "./lessons";
const Schema = lazy(() =>
  import("./schema").then((m) => ({ default: m.Schema })),
);
const Retail = lazy(() =>
  import("./analytics").then((m) => ({ default: m.Retail })),
);
const Olap = lazy(() =>
  import("./analytics").then((m) => ({ default: m.Olap })),
);
const Sql = lazy(() => import("./analytics").then((m) => ({ default: m.Sql })));
import "./style.css";
const names = [
  "Overview",
  "Dimensional Modeling",
  "Fact Tables",
  "Dimension Tables",
  "Schema Visualizer",
  "Conformed Dimensions",
  "Slowly Changing Dimensions",
  "Dimension Hierarchies",
  "OLAP Operations",
  "Advanced Techniques",
  "Retail Sales Case Study",
  "SQL Playground",
];
const icons = [
  LayoutDashboard,
  Workflow,
  Table2,
  PanelsTopLeft,
  Network,
  Combine,
  History,
  GitFork,
  Box,
  Shapes,
  Store,
  Terminal,
];
const desc = [
  "",
  "Turn raw transactions into a dimensional model using Kimball’s four-step process.",
  "Explore measures, grain, and the six types of fact tables.",
  "Discover the keys and attributes that give business data context.",
  "Explore relationships in star, snowflake, and constellation schemas.",
  "Connect business processes through shared dimensions.",
  "Track how customer attributes change over time.",
  "Explore how levels of detail shape aggregation.",
  "Slice, dice, and drill into a retail sales cube.",
  "Explore practical patterns for complex business data.",
  "Transform retail transactions into a working analytical warehouse.",
  "Write and run SQL against the retail warehouse.",
];
const groups = [
  ["WORKSPACE", [0]],
  ["MODELING FUNDAMENTALS", [1, 2, 3, 4]],
  ["DIMENSIONAL TECHNIQUES", [5, 6, 7, 8, 9]],
  ["PRACTICE LAB", [10, 11]],
] as const;
const stages = [
    "Raw Data",
    "ETL",
    "Data Warehouse",
    "OLAP",
    "Business Intelligence",
  ],
  captions = [
    "Source records",
    "Clean & transform",
    "Structured storage",
    "Explore dimensions",
    "Actionable insights",
  ],
  detail = [
    "Retail tills capture each product sold, its price, and the store.",
    "Extract the records, clean missing values, and assign dimension keys.",
    "Store line-item measures in a fact table linked to descriptive dimensions.",
    "Group sales by month, category, or city to compare results.",
    "Use revenue and profit trends to guide retail decisions.",
  ];
const slug = (n: string) => n.toLowerCase().replaceAll(" ", "-"),
  loc = () =>
    Math.max(
      0,
      names.findIndex((n) => slug(n) === location.hash.slice(1)),
    );
function App() {
  const [page, go] = useState(loc),
    [dark, d] = useState(localStorage.theme === "dark"),
    [collapsed, c] = useState(false),
    [stage, s] = useState(-1);
  useEffect(() => {
    const f = () => {
      go(loc());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const nav = (i: number) => {
    location.hash = slug(names[i]);
    if (innerWidth < 800) c(false);
  };
  return (
    <div
      className={
        "app " + (dark ? "dark " : "") + (collapsed ? "collapsed" : "")
      }
    >
      <aside>
        <div className="brand">
          <b>
            <Layers3 size={26} />
          </b>
          <span>DimenFlow</span>
        </div>
        <nav>
          {groups.map(([group, items]) => (
            <section key={group}>
              <h5>{group}</h5>
              {items.map((i) => {
                const Icon = icons[i];
                return (
                  <button
                    title={names[i]}
                    key={i}
                    className={i === page ? "active" : ""}
                    onClick={() => nav(i)}
                  >
                    <Icon size={17} />
                    <span>{names[i]}</span>
                  </button>
                );
              })}
            </section>
          ))}
        </nav>
        <div className="asidefoot">
          <GraduationCap size={20} />
          <span>Learning workspace</span>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <button aria-label="Toggle sidebar" onClick={() => c(!collapsed)}>
              {collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>
            <i />
            Workspace <ChevronRight size={13} />
            <strong>{names[page]}</strong>
          </div>
          <button
            className="theme"
            onClick={() => {
              d(!dark);
              localStorage.theme = dark ? "light" : "dark";
            }}
          >
            {dark ? <Moon size={15} /> : <Sun size={15} />}{" "}
            {dark ? "Dark" : "Light"} mode
          </button>
        </header>
        <motion.article
          key={page}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {page === 0 ? (
            <>
              <div className="herobox">
                <div className="herotext">
                  <div className="eyebrow">
                    <span /> INTERACTIVE LEARNING STUDIO
                  </div>
                  <h1>
                    From Raw Data to
                    <br />
                    <em>Business Intelligence.</em>
                  </h1>
                  <p>Model Data. Discover Insights.</p>
                  <button onClick={() => nav(1)}>
                    Start Exploring <ArrowRight size={15} />
                  </button>
                </div>
                <HeroArt />
              </div>
              <div className="sectiontitle">
                <h2>The data pipeline</h2>
                <span>
                  <Waypoints size={14} /> 5 stages
                </span>
              </div>
              <div className="pipeline">
                {stages.map((v, i) => {
                  const Icon = [
                    Database,
                    Filter,
                    Layers3,
                    Box,
                    ChartNoAxesCombined,
                  ][i];
                  return (
                    <button
                      key={v}
                      className={
                        "stage st" + i + (stage === i ? " selected" : "")
                      }
                      onClick={() => s(stage === i ? -1 : i)}
                    >
                      <div className="stagehead">
                        <b>
                          <Icon size={20} />
                        </b>
                        <small>0{i + 1}</small>
                      </div>
                      <strong>{v}</strong>
                      <small>{captions[i]}</small>
                      {i < 4 && (
                        <i>
                          <ChevronRight size={12} />
                        </i>
                      )}
                    </button>
                  );
                })}
              </div>
              {stage >= 0 && <p className="note">{detail[stage]}</p>}
              <div className="sectiontitle modules">
                <div>
                  <h2>Learning modules</h2>
                  <p>Explore dimensional modeling, one concept at a time.</p>
                </div>
                <span>
                  <BookOpen size={14} /> 10 modules
                </span>
              </div>
              <div className="cards">
                {names.slice(1, 11).map((n, j) => (
                  <button
                    className={"card card" + (j % 4)}
                    key={n}
                    onClick={() => nav(j + 1)}
                  >
                    <div className="cardart">
                      <small>MODULE {String(j + 1).padStart(2, "0")}</small>
                      <Diagram kind={j} />
                    </div>
                    <div className="cardbody">
                      <h3>{n}</h3>
                      <p>{desc[j + 1]}</p>
                      <strong>
                        Explore module <ArrowRight size={14} />
                      </strong>
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="lessonhead">
                <div className="kicker">
                  <BookOpen size={15} />{" "}
                  {page > 9 ? "Practice lab" : "Learning module"}
                </div>
                <h1>{names[page]}</h1>
                <p>{desc[page]}</p>
              </div>
              <Suspense fallback={<p className="note">Loading workspace…</p>}>
                {page === 4 ? (
                  <Schema />
                ) : page === 8 ? (
                  <Olap />
                ) : page === 10 ? (
                  <Retail />
                ) : page === 11 ? (
                  <Sql />
                ) : (
                  <Lesson page={page} />
                )}
              </Suspense>
            </>
          )}
        </motion.article>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
