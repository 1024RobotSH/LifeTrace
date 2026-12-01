import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { initializeDatabase } from "./db/database";
import "./index.css";
import App from "./App.tsx";

const root = createRoot(document.getElementById("root")!);

async function bootstrap(): Promise<void> {
  try {
    await initializeDatabase();
    root.render(
      <StrictMode>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <App />
        </BrowserRouter>
      </StrictMode>,
    );
  } catch (error) {
    console.error("Database initialization failed", error);
    root.render(
      <main role="alert" className="page-shell">
        <h1>数据存储暂时无法打开</h1>
        <p>请检查浏览器的本地存储设置后刷新页面。已有数据不会被自动清除。</p>
      </main>,
    );
  }
}

void bootstrap();
