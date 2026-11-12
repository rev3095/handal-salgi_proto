import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  // 5173은 다른 프로젝트와 겹쳐서 5190을 기본으로 쓴다. 쓰이고 있으면 다음 번호로 띄운다.
  server: { port: 5190, strictPort: false },
  preview: { port: 4190 },
});
