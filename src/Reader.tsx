import {WestPlan} from "./WestPlan";
import { projects } from "./projects";
import { chapters, entries, sources } from "./guide";
import { scenes } from "./story";
import { Credits } from "./Cover";
export default function Reader() {
  return (
    <div id="reader">
      <header>
        <strong>
          Duke, <i>2031</i>
        </strong>
        <small>READING EDITION</small>
      </header>
      <div style={{padding:"14px 5%"}}>
        <h2>West Campus</h2>
        <WestPlan/>
        <small>© OpenStreetMap contributors · <a href="https://www.openstreetmap.org/copyright">ODbL</a></small>
        <p>This preview shows the street map. Open the HTML file in a browser with JavaScript and WebGL to walk in 3D.</p>
      </div>
      <section className="cover">
        <div>
          <small>CLASS OF 2031　 /　 01</small>
          <h1>Before Duke</h1>
          <em>{chapters[0][1]}</em>
          <p>{chapters[0][2]}</p>
        </div>
      </section>
      <main>
        <p>
          Open in a browser with JavaScript enabled for search, bookmarks and
          story choices. The interactive edition also holds the full 2026–27
          course catalog with prerequisite maps and recent timetables, a
          four-year course planner, every DukeGroups listing, undergraduate
          honors theses with their advisors, and sourced notes on funding,
          clinical work, the arts and pre-arrival deadlines.
        </p>
        <div className="contents">
          {chapters.map(([name], i) => (
            <a href={"#part" + i} key={name}>
              {name}
            </a>
          ))}
          <a href="#story">Story</a>
        </div>
        {chapters.map(([title, period, desc], i) => (
          <div key={title} id={"part" + i} className="chapter">
            <small>
              0{i + 1}　 /　 {period}
            </small>
            <h2>{title}</h2>
            {i > 0 && <p>{desc}</p>}
            {entries
              .filter((e) => e[1] === i)
              .map(([id, , when, name, body, url]) => (
                <div className="item" key={id} id={"read-" + id}>
                  <small>{when}</small>
                  <h3>{name}</h3>
                  <p>{body}</p>
                  {id === "match" && (
                    <a href="#projects">Read all 21 project descriptions ↓　</a>
                  )}
                  {url && <a href={sources[url]}>Source ↗</a>}
                </div>
              ))}
          </div>
        ))}
        <div id="projects">
          <h2>Orientation projects</h2>
          <a href={sources.week}>Duke project descriptions ↗</a>
          {projects.map(([name, group, body]) => (
            <div key={name} className="item">
              <small>{group}</small>
              <h3>{name}</h3>
              <p>{body}</p>
            </div>
          ))}
          <a href="#read-match">Back to the questionnaire ↑</a>
        </div>
        <div id="story" className="chapter">
          <small>FICTION　 /　 AUGUST 2027</small>
          <h2>Four years at Duke</h2>
          {scenes.map(([title, body], i) => (
            <div key={title} className="item">
              <small>
                {
                  [
                    "Move-in",
                    "Path one · Offer tape",
                    "Path two · Go to dinner",
                  ][i]
                }
              </small>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </main>
      <Credits />
    </div>
  );
}
