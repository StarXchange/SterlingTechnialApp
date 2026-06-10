//@ts-nocheck
//@ts-nocheck
import { StrictMode } from "react";
import { createRoot } from 'react-dom/client'
import { BrowserRouter as Router } from "react-router-dom";
import './styles/global.css'
import { store } from "./features/store";
import { Provider } from "react-redux";
import { ToastProvider } from "./components/ui/toast";
import { Toaster } from "./components/ui/sonner";
import App from "./App";
import AuthErrorProvider from "./components/Modals/AuthErrorProvider";

createRoot(document.getElementById("root")!).render(
  <Router>
    <StrictMode>
      <Provider store={store}>
        <ToastProvider>
          <AuthErrorProvider>
            <App />
            <Toaster position="top-right" richColors />
          </AuthErrorProvider>
        </ToastProvider>
      </Provider>
    </StrictMode>
  </Router>
);
