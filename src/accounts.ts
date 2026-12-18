import updates from "./data/updates.json";
import evidence from "../knowledge/students.json";

export type Item = (typeof evidence.groups)[number]["items"][number];
export const sources: Record<
  string,
  { url: string; year: number | string | null; kind: string; family: string }
> = evidence.sources;
export const groups = evidence.groups.map((g) => ({
  ...g,
  items: [...g.items],
}));
updates.forEach(([topic, subject, account, body, year, kind, url], i) => {
  const source = "update" + i;
  sources[source] = {
    year,
    kind: String(kind),
    url: String(url),
    family: String(url),
  };
  groups
    .find((g) => g.topic === topic)!
    .items.push({
      source,
      subject: String(subject),
      account: String(account),
      body: String(body),
      experienceYear: null,
      sentiment: "Mixed",
    });
});
export const all = groups.flatMap((g) => g.items);
