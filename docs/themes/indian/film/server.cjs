const http = require("http"), fs = require("fs"), path = require("path");
const GLB = "E:/Mysterynights/assets-src/bazaar/indian_train__interior__exterior.glb";
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "POST" && u.pathname === "/save") {
    const name = path.basename(u.searchParams.get("name") || "x.png");
    const chunks = []; req.on("data", (c) => chunks.push(c));
    req.on("end", () => { fs.writeFileSync(path.join(__dirname, "out", name), Buffer.concat(chunks)); res.end("saved " + name); });
    return;
  }
  if (u.pathname.startsWith("/p/")) { const f = "E:/Mysterynights/assets-src/pichwai/" + path.basename(decodeURIComponent(u.pathname)); res.setHeader("content-type", "model/gltf-binary"); fs.createReadStream(f).pipe(res); return; }
  if (u.pathname.startsWith("/a/")) { const f = "E:/Mysterynights/assets-src/bazaar/" + path.basename(decodeURIComponent(u.pathname)); res.setHeader("content-type", "model/gltf-binary"); fs.createReadStream(f).pipe(res); return; }
  if (u.pathname === "/station.glb") { res.setHeader("content-type", "model/gltf-binary"); fs.createReadStream("E:/Mysterynights/assets-src/bazaar/indian_railway_station.glb").pipe(res); return; }
  if (u.pathname === "/model.glb") { res.setHeader("content-type", "model/gltf-binary"); fs.createReadStream(GLB).pipe(res); return; }
  const f = path.join(__dirname, u.pathname === "/" ? "index.html" : path.basename(u.pathname));
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  res.setHeader("content-type", f.endsWith(".html") ? "text/html" : "text/javascript");
  fs.createReadStream(f).pipe(res);
}).listen(3999, () => console.log("on 3999"));
