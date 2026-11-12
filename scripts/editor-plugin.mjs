// 개발 서버 전용 편집기 API. `vite`(npm run dev / npm run editor)일 때만 붙고, 빌드 결과에는 들어가지 않습니다.
//   GET  /__editor/files              data/*.json 목록
//   GET  /__editor/data/:file         파일 원문
//   POST /__editor/check/:file        {text} 로 바꿨다고 치고 데이터 점검(쓰지 않음)
//   PUT  /__editor/data/:file         {text, force?} 점검 후 백업하고 저장(2칸 들여쓰기)
// data/ 바로 아래의 이름.json 만 다룹니다(경로 이동·숨김 파일 거부). 백업은 data/.backup/ 에 남깁니다.
import { readFile, writeFile, readdir, mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import { checkData, REQUIRED_FILES } from "./check-data-lib.mjs";

const NAME = /^[a-z0-9][a-z0-9_-]{0,60}\.json$/i;

export function contentEditor({ dataDir = "data" } = {}) {
  let dir = path.resolve(dataDir);
  let backupDir = path.join(dir, ".backup");

  const listFiles = async () => (await readdir(dir, { withFileTypes: true })).filter((e) => e.isFile() && NAME.test(e.name)).map((e) => e.name).sort();
  const safeName = async (name) => {
    if (!NAME.test(name)) return null;
    const files = await listFiles();
    return files.includes(name) ? name : null;
  };
  const readBody = (req) =>
    new Promise((resolve, reject) => {
      let s = "";
      req.setEncoding("utf8");
      req.on("data", (c) => {
        s += c;
        if (s.length > 20e6) reject(new Error("too large"));
      });
      req.on("end", () => resolve(s));
      req.on("error", reject);
    });
  const send = (res, code, obj) => {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(obj));
  };
  /** 한 파일을 바꿨다고 치고 전체 점검 */
  const runCheck = async (name, parsed) => {
    const data = {};
    for (const f of REQUIRED_FILES) {
      if (`${f}.json` === name) data[f] = parsed;
      else {
        try {
          data[f] = JSON.parse(await readFile(path.join(dir, `${f}.json`), "utf8"));
        } catch {
          data[f] = null;
        }
      }
    }
    const r = checkData(data);
    if (!REQUIRED_FILES.includes(name.replace(/\.json$/, ""))) r.note = "이 파일은 데이터 점검 규칙 대상이 아닙니다(JSON 문법만 확인).";
    return r;
  };

  return {
    name: "handal-content-editor",
    apply: "serve",
    configResolved(config) {
      dir = path.resolve(config.root, dataDir);
      backupDir = path.join(dir, ".backup");
    },
    configureServer(server) {
      server.middlewares.use("/__editor", async (req, res) => {
        try {
          // 같은 컴퓨터에서 연 페이지만 허용(다른 사이트가 localhost 로 쓰기 요청을 보내는 것 차단)
          const origin = req.headers.origin;
          if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)) return send(res, 403, { error: "허용되지 않은 요청 출처" });
          const url = new URL(req.url ?? "/", "http://x");
          const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
          if (req.method === "GET" && parts[0] === "files" && parts.length === 1) return send(res, 200, { files: await listFiles() });
          if (parts.length !== 2 || !["data", "check"].includes(parts[0])) return send(res, 404, { error: "없는 주소" });
          const name = await safeName(parts[1]);
          if (!name) return send(res, 400, { error: `다룰 수 없는 파일 이름: ${parts[1]}` });
          const file = path.join(dir, name);

          if (req.method === "GET" && parts[0] === "data") return send(res, 200, { name, text: await readFile(file, "utf8") });

          if ((req.method === "POST" && parts[0] === "check") || (req.method === "PUT" && parts[0] === "data")) {
            if (!String(req.headers["content-type"] ?? "").includes("application/json")) return send(res, 415, { error: "JSON 으로 보내야 함" });
            const body = JSON.parse(await readBody(req));
            let parsed;
            try {
              parsed = JSON.parse(body.text);
            } catch (e) {
              return send(res, 422, { error: `JSON 문법 오류: ${e.message}` });
            }
            const check = await runCheck(name, parsed);
            if (parts[0] === "check") return send(res, 200, { check });
            if (check.errors.length && !body.force) return send(res, 409, { error: "점검 오류가 있어 저장하지 않았습니다", check });
            await mkdir(backupDir, { recursive: true });
            const stamp = new Date().toISOString().replace(/[:.]/g, "-");
            const backup = path.join(backupDir, `${name.replace(/\.json$/, "")}.${stamp}.json`);
            await copyFile(file, backup);
            await writeFile(file, JSON.stringify(parsed, null, 2) + "\n", "utf8");
            server.config.logger.info(`[편집기] data/${name} 저장 (백업: data/.backup/${path.basename(backup)})`, { timestamp: true });
            return send(res, 200, { ok: true, backup: `data/.backup/${path.basename(backup)}`, check });
          }
          return send(res, 405, { error: "허용되지 않은 방식" });
        } catch (e) {
          return send(res, 500, { error: String(e?.message ?? e) });
        }
      });
    },
  };
}
