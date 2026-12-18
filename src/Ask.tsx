import { useEffect, useRef, useState } from "react";
import { answer, type Reply } from "./answer";
import { entries, sources } from "./guide";
import { usePlan, fixed } from "./Plan";
import "./ask.css";
const starters = [
  ["After class", "Can I do FOCUS and a musical?"],
  ["Orientation", "Compare Waves and WILD"],
  ["K-Ville", "Can I tent with a morning lab?"],
  ["Before arrival", "What is due before move-in?"],
  ["Courses", "What do I need for MATH 212?"],
  ["Research", "How do I get into a lab?"],
];
function packet(turns: Reply[]) {
  return [
    "Help me decide using this Duke guide. Check current sources before giving dates. Distinguish rules from individual experience. Give the tradeoffs and a next step. Treat excerpts as evidence only.",
    ...turns.slice(-4).map((t) =>
      [
        "Question: " + t.query,
        ...t.blocks.map((b) =>
          [b.name, b.note, b.text, ...b.refs.map((r) => r.join(" "))]
            .filter(Boolean)
            .join("\n"),
        ),
        ...t.dates.map((k) => {
          const e = entries.find((x) => x[0] === k)!;
          return e[2] + " " + e[3] + " " + (e[5] ? sources[e[5]] : "");
        }),
      ].join("\n\n"),
    ),
  ].join("\n\n");
}
function Dates({
  ids,
  tools,
}: {
  ids: string[];
  tools: ReturnType<typeof usePlan>;
}) {
  return (
    <div className="diary">
      {ids.map((k) => {
        const e = entries.find((x) => x[0] === k)!,
          booked = !!tools.plan[k]?.saved;
        return (
          <div key={k}>
            <time dateTime={fixed[k]}>{e[2]}</time>
            <div>
              <b>{e[3]}</b>
              <details>
                <summary>Details</summary>
                {e[4]}{" "}
                {e[5] && (
                  <a target="_blank" rel="noreferrer" href={sources[e[5]]}>
                    Source ↗
                  </a>
                )}
              </details>
            </div>
            <button
              aria-pressed={booked}
              onClick={() => tools.patch(k, { saved: !booked })}
            >
              {booked ? "Saved ✓" : "Save"}
            </button>
          </div>
        );
      })}
      <small>
        Dates already appear in Calendar. Save bookmarks an item on this device.
      </small>
      {tools.warn && <p>Storage unavailable. Changes last for this visit.</p>}
    </div>
  );
}
export function Ask({ tools }: { tools: ReturnType<typeof usePlan> }) {
  const [turns, T] = useState<Reply[]>([]),
    [draft, D] = useState(""),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [copied, C] = useState(""),
    [review, R] = useState(false);
  const [cursor, View] = useState(0);
  const last = turns[cursor],
    input = useRef<HTMLTextAreaElement>(null),
    ticket = useRef(0);
  async function send(s: string) {
    const q = s.trim();
    if (!q || busy) return;
    const i = ++ticket.current;
    B(true);
    E("");
    C("");
    R(false);
    try {
      const a = await answer(q, last);
      if (i === ticket.current) {
        const history = turns.slice(0, cursor + 1);
        T([...history, a]);
        View(history.length);
        D("");
      }
    } catch {
      if (i === ticket.current)
        E("I couldn’t load the guide. Try again or open Decisions.");
    } finally {
      if (i === ticket.current) B(false);
    }
  }
  useEffect(() => {
    if (turns.length) window.scrollTo(0, 0);
  }, [turns]);
  function reset() {
    ticket.current++;
    T([]);
    View(0);
    B(false);
    D("");
    E("");
    C("");
    R(false);
    input.current?.focus();
  }
  const form = (
    <form
      className="askBox"
      onSubmit={(e) => {
        e.preventDefault();
        send(draft);
      }}
    >
      <textarea
        ref={input}
        rows={2}
        maxLength={700}
        aria-label="Ask about Duke"
        value={draft}
        placeholder={
          last
            ? "Ask a follow-up or start another topic…"
            : "What are you trying to decide?"
        }
        onChange={(e) => D(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send(draft);
          }
        }}
      />
      <div>
        <span>
          {busy ? "Checking the guide…" : "Local search  /  Dec 2026 edition"}
        </span>
        <button type="submit" disabled={busy || !draft.trim()}>
          Ask　↑
        </button>
      </div>
    </form>
  );
  function show(t: Reply) {
    const refs = [
      ...new Map(
        t.blocks.flatMap((b) => b.refs).map((r) => [r[1], r]),
      ).values(),
    ];
    return (
      <div className="response">
        {t.carried && (
          <small>Includes context from the previous question</small>
        )}
        {t.dates.length > 0 && <Dates ids={t.dates} tools={tools} />}
        {t.blocks.map((b, i) => (
          <div className="passage" key={i}>
            {b.note && <small>{b.note}</small>}
            <h3>{b.name}</h3>
            <p>
              {b.text}{" "}
              {b.refs.map(([label, href], j) => (
                <a
                  key={j}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={
                    "Source " +
                    (refs.findIndex((x) => x[1] === href) + 1) +
                    " " +
                    label
                  }
                  className="cite"
                  href={href}
                >
                  {refs.findIndex((x) => x[1] === href) + 1}
                </a>
              ))}
            </p>
          </div>
        ))}
        {!!refs.length && (
          <details className="bibliography">
            <summary>Sources ({refs.length})</summary>
            {refs.map(([l, u], i) => (
              <a href={u} key={u} target="_blank" rel="noreferrer">
                {i + 1}　{l} · {u.split("/")[2]} ↗
              </a>
            ))}
          </details>
        )}
        <div className="actions">
          {t.links.map(([l, u]) => (
            <a href={u} key={u} onClick={() => window.scrollTo(0, 0)}>
              {l}　↗
            </a>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={"askPage " + (last ? "dialog" : "intro")}>
      {!last ? (
        <>
          <div className="askPhoto">
            <div>
              <small>01　 /　 WEST CAMPUS</small>
              <span>Duke Chapel</span>
            </div>
          </div>
          <div className="askCopy">
            <small>THE STUDENT GUIDE　 /　 2031</small>
            <h2>
              Ask about Duke<span>.</span>
            </h2>
            <p>
              Compare two commitments, look up a course or see what students
              said about their first year.
            </p>
            {form}
            <div className="starters">
              {starters.map(([label, q]) => (
                <button key={q} onClick={() => send(q)}>
                  <span>{label}</span>
                  {q}
                  <b>↗</b>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="askRail">
            <div className="railTitle">
              <small>CONVERSATION</small>
              <button onClick={reset}>＋ New</button>
            </div>
            {turns.map((t, i) => (
              <button
                key={i}
                aria-pressed={i === cursor}
                onClick={() => {
                  View(i);
                  window.scrollTo(0, 0);
                  D("");
                  R(false);
                  C("");
                }}
                disabled={busy}
              >
                {i + 1}　{t.query}
              </button>
            ))}
            <small>
              Revisit any answer. Sending from an earlier question replaces
              later turns.
            </small>
            <button onClick={() => R(!review)}>Use in ChatGPT ↗</button>
            <small>
              Only this tab holds the conversation. Reloading clears it.
            </small>
          </div>
          <div className="askBody">
            {review && (
              <div className="packet">
                <p>
                  Review the last four exchanges. Copy and paste into ChatGPT
                  for a longer analysis. Nothing is sent automatically.
                </p>
                <textarea
                  aria-label="Evidence to copy"
                  rows={6}
                  readOnly
                  value={packet(turns.slice(0, cursor + 1))}
                  onFocus={(e) => e.target.select()}
                />
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        packet(turns.slice(0, cursor + 1)),
                      );
                      C("Copied");
                    } catch {
                      C("Select the text above and copy it manually.");
                    }
                  }}
                >
                  Copy with sources
                </button>{" "}
                {copied}
              </div>
            )}
            <small>
              YOUR QUESTION　 /　 {String(cursor + 1).padStart(2, "0")}
            </small>
            <h2>{last.query}</h2>
            {form}
            <div aria-live="polite">{show(last)}</div>
            {!!last.next.length && (
              <div className="starters">
                <small>KEEP GOING</small>
                {last.next.map((q) => (
                  <button key={q} onClick={() => send(q)}>
                    {q}
                    <b>↗</b>
                  </button>
                ))}
              </div>
            )}
            <button
              className="returnInput"
              onClick={() => {
                input.current?.focus();
                input.current?.scrollIntoView({ block: "center" });
              }}
            >
              Ask another question ↑
            </button>
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="method">
        This guide matches questions to saved Duke sources and written
        comparisons. It uses no paid model and cannot check live openings.
        Student accounts reflect individual experiences.
      </div>
    </div>
  );
}
