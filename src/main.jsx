import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Cascade order: tokens first (everything reads them), then the reset, then
// shared controls so components can still override them.
import "./styles/tokens.css";
import "./index.css";
import "./styles/controls.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
