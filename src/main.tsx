
  import { createRoot } from "react-dom/client";
  import App from "./App.tsx";
import { Toaster } from "sonner";
import { DemoHotkeys } from "./components/DemoHotkeys";
  import "./index.css";

  createRoot(document.getElementById("root")!).render(<>
  <App />
  <Toaster position="top-right" richColors closeButton />
  <DemoHotkeys />
</>);
  