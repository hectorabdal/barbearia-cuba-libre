import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilo.css";
import App from "./App";
import { ProvedorDados } from "./store";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ProvedorDados>
      <App />
    </ProvedorDados>
  </StrictMode>,
);
