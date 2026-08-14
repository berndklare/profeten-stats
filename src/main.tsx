import "@radix-ui/themes/styles.css";
import "./index.css";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IdentityProvider } from "./components/IdentityProvider/IdentityProvider";
import { ThemeProvider } from "./components/ThemeProvider/ThemeProvider";
import { router } from "./router";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <ThemeProvider>
      <IdentityProvider>
        <RouterProvider router={router} />
      </IdentityProvider>
    </ThemeProvider>
  </StrictMode>,
);
