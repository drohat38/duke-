import { entries, sources, type Entry } from "./guide";
import { fixed } from "./Plan";

// The next published dates after today, so an admitted student sees what is due first.
export function Upcoming({
  jump,
  open,
}: {
  jump: (e: Entry) => void;
  open: (mode: string, id: string) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const next = entries
    .filter((e) => fixed[e[0]] && fixed[e[0]] >= today)
    .sort((a, b) => fixed[a[0]].localeCompare(fixed[b[0]]))
    .slice(0, 3);
  if (!next.length) return null;
  return (
    <div className="upcoming" aria-label="Next published dates">
      <small>NEXT CONFIRMED DATES</small>
      {next.map((e) => {
        const days = Math.round((Date.parse(fixed[e[0]]) - Date.parse(today)) / 864e5);
        return (
          <button key={e[0]} onClick={() => jump(e)}>
            <time>{e[2]}</time>
            <b>{e[3]}</b>
            <span>
              {days === 0 ? "Today" : days + " days"} ·{" "}
              {e[5] ? new URL(sources[e[5]]).hostname.replace("www.", "") : ""}
            </span>
          </button>
        );
      })}
      <p>
        Unpublished for 2027 so far: FOCUS and Constellation lists, the preference-form window and the housing application.{" "}
        <button className="inline" onClick={() => open("Research", "arrival")}>
          See every pre-arrival item and its status →
        </button>
      </p>
    </div>
  );
}
