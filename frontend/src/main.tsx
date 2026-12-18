import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

/**
 * React 页面入口：把 App 挂到 index.html 的 root 节点上。
 */
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("找不到 root 节点");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
