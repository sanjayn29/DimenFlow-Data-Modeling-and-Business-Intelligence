import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Row } from "./data";
export function Table({
  rows,
  title,
  onPick,
}: {
  rows: Row[];
  title?: string;
  onPick?: (r: Row) => void;
}) {
  const [page, set] = useState(0),
    p = Math.min(page, Math.max(0, Math.ceil(rows.length / 7) - 1)),
    cols = Object.keys(rows[0] ?? {});
  return (
    <section
      className={`tablecard ${title?.startsWith("Rejected") ? "rejected" : title?.includes("dim_") ? "dim" : title?.includes("fact") ? "fact" : ""}`}
    >
      {title && <h3>{title}</h3>}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {cols.map((k) => (
                <th key={k}>{k.replaceAll("_", " ")}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(p * 7, p * 7 + 7).map((r, i) => (
              <motion.tr
                initial={{ opacity: 0.3 }}
                animate={{ opacity: 1 }}
                key={JSON.stringify(r) + i}
                onClick={() => onPick?.(r)}
                className={[
                  onPick ? "pick" : "",
                  r.current === "No"
                    ? "historical"
                    : r.current === "Yes"
                      ? "newrow"
                      : "",
                ].join(" ")}
              >
                {cols.map((k) => (
                  <td key={k}>{r[k]}</td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer>
        {rows.length} records{" "}
        {rows.length > 7 && (
          <span>
            <button disabled={!p} onClick={() => set(p - 1)}>
              ‹
            </button>{" "}
            {p + 1} / {Math.ceil(rows.length / 7)}{" "}
            <button
              disabled={(p + 1) * 7 >= rows.length}
              onClick={() => set(p + 1)}
            >
              ›
            </button>
          </span>
        )}
      </footer>
    </section>
  );
}
export function Playback({
  step,
  set,
  max,
}: {
  step: number;
  set: (n: number) => void;
  max: number;
}) {
  const [run, play] = useState(false),
    [speed, s] = useState(1);
  useEffect(() => {
    if (!run) return;
    if (step >= max) {
      play(false);
      return;
    }
    const t = setTimeout(() => set(step + 1), 1300 / speed);
    return () => clearTimeout(t);
  }, [step, set, max, run, speed]);
  return (
    <div className="controls">
      <button
        disabled={!step}
        aria-label="Previous step"
        onClick={() => set(step - 1)}
      >
        <ChevronLeft size={15} />
      </button>
      <button
        onClick={() => {
          if (step === max) set(0);
          play(!run);
        }}
      >
        {run ? <Pause size={14} /> : <Play size={14} />}{" "}
        {run ? "Pause" : step === max ? "Replay" : "Play"}
      </button>
      <button
        disabled={step === max}
        aria-label="Next step"
        onClick={() => set(step + 1)}
      >
        <ChevronRight size={15} />
      </button>
      <select
        aria-label="Animation speed"
        value={speed}
        onChange={(e) => s(+e.target.value)}
      >
        {[0.5, 1, 2].map((n) => (
          <option key={n} value={n}>
            {n}×
          </option>
        ))}
      </select>
      <button
        onClick={() => {
          play(false);
          set(0);
        }}
      >
        <RotateCcw size={14} /> Reset
      </button>
      <small>
        Step {step + 1} of {max + 1}
      </small>
    </div>
  );
}
export function Select({
  label,
  values,
  value,
  set,
}: {
  label: string;
  values: string[];
  value: string;
  set: (s: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
