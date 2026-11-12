// 개발 서버의 /__editor API 호출(scripts/editor-plugin.mjs)
export interface CheckResult { errors: string[]; warnings: string[]; summary: string; note?: string }
const j = async <T,>(r: Response): Promise<T> => {
  const body = await r.json().catch(() => ({ error: `응답을 읽지 못함 (${r.status})` }));
  if (!r.ok && !(r.status === 409 && body.check)) throw new Error(body.error ?? `오류 ${r.status}`);
  return body as T;
};
const json = (method: string, text: string, force = false) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, force }) });
export const listFiles = () => fetch("/__editor/files").then((r) => j<{ files: string[] }>(r)).then((b) => b.files);
export const loadFile = (f: string) => fetch(`/__editor/data/${encodeURIComponent(f)}`).then((r) => j<{ text: string }>(r)).then((b) => b.text);
export const checkFile = (f: string, text: string) => fetch(`/__editor/check/${encodeURIComponent(f)}`, json("POST", text)).then((r) => j<{ check: CheckResult }>(r)).then((b) => b.check);
export const saveFile = (f: string, text: string, force: boolean) =>
  fetch(`/__editor/data/${encodeURIComponent(f)}`, json("PUT", text, force)).then((r) => j<{ ok?: boolean; backup?: string; error?: string; check: CheckResult }>(r));
