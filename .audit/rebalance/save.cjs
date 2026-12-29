const { chromium } = require("../field/node_modules/playwright");
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
let root = path.resolve(__dirname, "before");
const srv = http.createServer((req, res) => {
  const file = path.resolve(root, "." + req.url);
  if (
    !file.startsWith(root + "/") ||
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  ) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "content-type",
    { ".js": "text/javascript", ".css": "text/css", ".html": "text/html" }[
      path.extname(file)
    ] || "application/octet-stream",
  );
  res.setHeader("cache-control", "no-store");
  fs.createReadStream(file).pipe(res);
});
srv.listen(0, "127.0.0.1", async () => {
  const b = await chromium.launch({ chromiumSandbox: true });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => console.log(e));
    await p.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
    for (const id of ["new-game", "ok", "menu", "save-exit"])
      await p.locator("#" + id).click();
    await p.locator("#continue:enabled").waitFor();
    console.log("old", await p.locator("#continue").innerText());
    root = process.cwd();
    await p.reload();
    await p.locator("#continue:enabled").click();
    await p.locator("#campaign").click();
    console.log(
      "new",
      (await p.locator("dialog[open]").innerText()).slice(0, 125),
    );
  } finally {
    await b.close();
    srv.close();
  }
});
