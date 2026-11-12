import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// 개발 서버에서만 쓰는 데이터 편집기 API(/__editor). 빌드에는 들어가지 않음. README '데이터 편집기' 참고.
import { contentEditor } from "./scripts/editor-plugin.mjs";

export default defineConfig({
  plugins: [react(), contentEditor({ dataDir: "data" })],
  base: "./",
  // 5173은 다른 프로젝트와 겹쳐서 5190을 기본으로 쓴다. 쓰이고 있으면 다음 번호로 띄운다.
  server: { port: 5190, strictPort: false },
  preview: { port: 4190 },
});
