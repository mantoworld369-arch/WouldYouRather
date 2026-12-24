var http = require("http");
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var port = Number(process.env.PORT) || 4173;
var host = "127.0.0.1";
var types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json"
};

function fileFor(urlPath) {
  var clean = decodeURIComponent(urlPath.split("?")[0]);
  if (clean.indexOf("\0") !== -1) return null;
  if (clean === "/") clean = "/index.html";
  var rel = path.normalize(clean).replace(/^([/\\])+/, "");
  if (rel.indexOf("..") === 0) return null;
  var file = path.resolve(root, rel);
  if (file !== root && file.indexOf(root + path.sep) !== 0) return null;
  return file;
}

var server = http.createServer(function (req, res) {
  var file = fileFor(req.url || "/");
  if (!file) {
    res.writeHead(403);
    res.end("no");
    return;
  }
  fs.readFile(file, function (err, data) {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("not found");
      return;
    }
    var type = types[path.extname(file).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
    res.end(data);
  });
});

server.listen(port, host, function () {
  console.log("http://" + host + ":" + port);
});
