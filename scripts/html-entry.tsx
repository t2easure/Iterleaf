// 단일 HTML 빌드용 진입점 (npm run build:html)
import { createRoot } from "react-dom/client";
import App from "../components/App";

createRoot(document.getElementById("root")!).render(<App />);
