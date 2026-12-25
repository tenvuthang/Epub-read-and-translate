import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/tokens.css";
import { applyThemeAttributes, loadPreferences } from "./lib/storage/preferences";
import App from "./App";

// Apply persisted theme attributes before first paint to prevent theme flash
applyThemeAttributes(loadPreferences());

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
