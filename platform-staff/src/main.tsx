// pragma: allowlist secret
import { StrictMode } from "react";
import { createRoot as mountApp } from "react-dom/client"; // pragma: allowlist secret
import { App } from "./App";
import "./styles/index.css";

mountApp(document.getElementById("staff-app-mount")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);