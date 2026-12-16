import { projects } from "./projects";
import { useState } from "react";
export function Compare() {
  const [category, C] = useState("All");
  const [picks, P] = useState<string[]>([]);
  return (
    <div className="compare">
      <h3>Which orientation week?</h3>
      <p>
        Pick up to three to read together. Duke matches students from a
        questionnaire. These choices only change this comparison.
      </p>
      <div className="filters">
        {["All", ...new Set(projects.map((p) => p[1]))].map((k) => (
          <button key={k} aria-pressed={category === k} onClick={() => C(k)}>
            {k}
          </button>
        ))}
      </div>
      <div className="choices">
        {projects
          .filter(
            (p) =>
              category === "All" || category === p[1] || picks.includes(p[0]),
          )
          .map(([name]) => (
            <button
              key={name}
              disabled={picks.length === 3 && !picks.includes(name)}
              aria-pressed={picks.includes(name)}
              onClick={() =>
                P(
                  picks.includes(name)
                    ? picks.filter((n) => n !== name)
                    : [...picks, name],
                )
              }
            >
              {picks.includes(name) ? "✓ " : "+ "}
              {name}
            </button>
          ))}
      </div>
      {projects
        .filter((p) => picks.includes(p[0]))
        .map(([name, , body]) => (
          <p key={name}>
            <strong>{name}</strong> {body}
          </p>
        ))}
      {picks.length > 0 && (
        <button onClick={() => P([])}>Clear comparison</button>
      )}
    </div>
  );
}
