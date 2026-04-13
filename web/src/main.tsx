import React from "react";
import ReactDOM from "react-dom/client";
import { PrimeReactProvider } from "primereact/api";
import "primeicons/primeicons.css";
import "vidstack/styles/base.css";
import "./styles/reset.css";
import "./styles/theme.css";
import "./styles/layout.css";
import App from "./App";
import { I18nProvider } from "./i18n/provider";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <PrimeReactProvider value={{ unstyled: true }}>
    <I18nProvider>
      <App />
    </I18nProvider>
  </PrimeReactProvider>
);
