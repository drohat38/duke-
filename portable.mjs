import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, writeFileSync } from "node:fs";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
});
try {
  const { default: Reader } = await server.ssrLoadModule("/src/Reader.tsx");
  const markup = renderToStaticMarkup(createElement(Reader));
  const html = readFileSync("dist/index.html", "utf8");
  const script = html.match(/<script type="module"[^>]*>([\s\S]*?)<\/script>/);
  if (!script || !html.includes('<div id="root">'))
    throw Error("Check Vite output");
  writeFileSync(
    "dist/index.html",
    html
      .replace(script[0], "")
      .replace(
        "</body>",
        () => markup + "<script type=\"module\">" + script[1] + "</script></body>",
      ),
  );
  const portable = readFileSync("dist/index.html", "utf8");
  writeFileSync("dist/DukeMap.html", portable.replace(/<body\b/, "<body data-map"));
} finally {
  await server.close();
}
