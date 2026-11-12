// 데이터 편집기 진입점(editor.html). 개발 서버(npm run editor)에서만 씁니다. 배포 빌드에는 들어가지 않습니다.
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./editor.css";

createRoot(document.getElementById("root")!).render(<App />);
