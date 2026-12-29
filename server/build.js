import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";

const endpoint = process.env.RACE_SERVER_URL;
let html = readFileSync("index.html", "utf8");
if (endpoint) {
  const url = new URL(endpoint);
  if (
    url.protocol !== "wss:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw Error(
      "RACE_SERVER_URL must be a public wss:// endpoint without credentials, query or fragment",
    );
  html = html.replace(
    "</head>",
    `<meta name="race-server" content="${url.href}"></head>`,
  );
}
mkdirSync("dist", { recursive: true });
for (const name of readdirSync(".")) {
  if (["assets", "LICENSE", "race"].includes(name) || /\.(css|js)$/.test(name))
    cpSync(name, "dist/" + name, {
      recursive: true,
      filter: (path) => !path.endsWith(".test.js"),
    });
}
cpSync("node_modules/@ungap/structured-clone/esm", "dist/clone", {
  recursive: true,
});
cpSync("node_modules/@ungap/structured-clone/LICENSE", "dist/clone/LICENSE");
writeFileSync(
  "dist/index.html",
  html.replace("node_modules/@ungap/structured-clone/esm/", "clone/"),
);
