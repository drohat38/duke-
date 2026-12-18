import { West } from "./West";
import { useState } from "react";
import { entries, type Entry } from "./guide";
const places = [
  [
    "West Campus",
    "Duke Chapel",
    "The Chapel is on West Campus. To compare residence halls with the academic buildings you see here, allow time for a separate visit to East Campus.",
    "visit",
    130,
    134,
  ],
  [
    "Duke Health",
    "Medical Center",
    "Explore the research directory before arranging a visit. Check with the lab about access before entering a clinical or research building.",
    "lab",
    252,
    57,
  ],
  [
    "Central area",
    "Arts Annex",
    "Bring a drawing to work on or start one with studio materials. Check opening hours before making the trip.",
    "annex",
    386,
    166,
  ],
  [
    "East Campus",
    "First-year halls",
    "First-year move-in is Saturday, August 14, 2027. Check the unloading route for your assigned building.",
    "move",
    518,
    94,
  ],
] as const;
export function Atlas({ jump }: { jump: (e: Entry) => void }) {
  const [i, pick] = useState(0);
  const [area, name, blurb, id] = places[i];
  return (
    <>
      <West /><small>WEST TO EAST　 /　 SCHEMATIC ONLY</small>
      <h2>Campus notebook</h2>
      <div className="atlas">
        <div className="drawing">
          <svg viewBox="0 0 620 250" aria-hidden="true">
            <defs>
              <pattern
                id="grid"
                width="22"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <path d="M0 22V0H22" fill="none" stroke="#ced9ce" />
              </pattern>
            </defs>
            <rect width="620" height="250" fill="url(#grid)" />
            <g fill="none" stroke="#8da998" strokeWidth="1.4">
              {Array.from({ length: 9 }, (_, n) => (
                <path
                  key={n}
                  transform={"translate(0," + n * 7 + ")"}
                  d="M-10 128 Q30 55 101 130T270 146T490 165T645 119"
                />
              ))}
            </g>
            <path
              d="M130 134L252 57 L386 166L518 94"
              strokeDasharray="5 6"
              stroke="#153967"
              fill="none"
              strokeWidth="2"
            />
          </svg>
          {places.map(([, n, , , x, y], k) => (
            <button
              key={n}
              aria-pressed={i === k}
              aria-label={n}
              style={{ left: x / 6.2 + "%", top: y / 2.5 + "%" }}
              onClick={() => pick(k)}
            >
              {k + 1}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <small>
            0{i + 1}　 /　 {area}
          </small>
          <h3>{name}</h3>
          <p>{blurb}</p>
          <button onClick={() => jump(entries.find((e) => e[0] === id)!)}>
            Open related entry ↗
          </button>
        </div>
      </div>
      {places.map(([, n], k) => (
        <button
          className="place"
          key={n}
          aria-pressed={i === k}
          onClick={() => pick(k)}
        >
          0{k + 1}　{n}
        </button>
      ))}
      <p>
        Illustrated index only. For directions, use the{" "}
        <a href="https://maps.duke.edu/">Duke campus map ↗</a>.
      </p>
    </>
  );
}
