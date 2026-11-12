// 시드 데이터의 빠진 연결을 찾습니다: 지역마다 항공·헬스장·기후·치안 항목이 있는지, 출처 id가 등록돼 있는지.
// 규칙은 check-data-lib.mjs 에 있습니다(편집기도 같은 규칙으로 저장 전에 점검).
// 실행: npm run check
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { checkData, REQUIRED_FILES } from "./check-data-lib.mjs";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const load = async (f) => JSON.parse(await readFile(path.join(dir, `${f}.json`), "utf8"));
const data = Object.fromEntries(await Promise.all(REQUIRED_FILES.map(async (f) => [f, await load(f)])));
const { errors, warnings, summary } = checkData(data);
if (warnings.length) console.warn(["경고:", ...warnings].join("\n"));
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`데이터 점검 통과: ${summary}`);
