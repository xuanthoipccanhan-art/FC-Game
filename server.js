const path = require("path");
const express = require("express");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const ROOT = __dirname;

app.use("/css", express.static(path.join(ROOT, "css")));
app.use("/js", express.static(path.join(ROOT, "js")));
app.use("/logos", express.static(path.join(ROOT, "logos")));
app.use("/src/assets", express.static(path.join(ROOT, "src/assets")));

app.get("/", (_req, res) => {
  res.sendFile(path.join(ROOT, "index.html"));
});

app.get("/index.html", (_req, res) => {
  res.sendFile(path.join(ROOT, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Pitch Boss 27 server listening on http://${HOST}:${PORT}`);
});
