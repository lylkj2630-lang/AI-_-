// AI门店倍增系统 · 协作甘特图 轻量后端
// 零依赖：只用 Node 内置 http / fs / path，无需 npm install
// 运行：node server.js  然后浏览器打开 http://localhost:3000
// 部署：把整个文件夹丢到支持 Node 的托管（Render / Railway / Fly.io），拿到公网链接团队即可同步编辑

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "0.0.0.0"; // 监听所有网卡，局域网/公网同事才能访问
const DIR = __dirname;
const DATA_FILE = path.join(DIR, "data.json");
const MIME = { ".html":"text/html; charset=utf-8", ".js":"application/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".css":"text/css; charset=utf-8" };

function send(res, code, body, type){
  res.writeHead(code, { "Content-Type": type || "text/plain; charset=utf-8" });
  res.end(body);
}

function readData(){
  try { return fs.readFileSync(DATA_FILE, "utf8"); } catch(e){ return null; }
}
function writeData(str){ fs.writeFileSync(DATA_FILE, str); }

const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0];

  // 读取共享数据
  if (req.method === "GET" && url === "/api/data") {
    let d = readData();
    if (!d) { // 后端暂无数据：用前端默认数据初始化，保证首次可用
      try { d = fs.readFileSync(path.join(DIR, "default-data.js"), "utf8");
            const m = d.match(/window\.DEFAULT_DATA\s*=\s*([\s\S]*?);\s*$/);
            if (m) { d = m[1]; writeData(d); } } catch(e){ d = "null"; }
    }
    return send(res, 200, d || "null", "application/json; charset=utf-8");
  }

  // 写入共享数据（多人编辑都落这里，是"唯一真相源"）
  if (req.method === "POST" && url === "/api/data") {
    let body = "";
    req.on("data", c => body += c);
    req.on("end", () => {
      try { JSON.parse(body); } catch(e){ return send(res, 400, "bad json"); }
      writeData(body);
      return send(res, 200, JSON.stringify({ ok: true }));
    });
    return;
  }

  // 静态文件（index.html / default-data.js 等）
  let file = url === "/" ? "/index.html" : url;
  const fp = path.join(DIR, path.normalize(file));
  if (!fp.startsWith(DIR)) return send(res, 403, "forbidden");
  fs.readFile(fp, (err, buf) => {
    if (err) return send(res, 404, "not found");
    send(res, 200, buf, MIME[path.extname(fp)] || "application/octet-stream");
  });
});

server.listen(PORT, HOST, () => {
  console.log("✅ 甘特图协作服务已启动： http://localhost:" + PORT);
  console.log("   局域网内把 http://你的内网IP:" + PORT + " 发给同事也能同步编辑");
  console.log("   监听地址 HOST=" + HOST + "（已对局域网/公网开放）");
});
