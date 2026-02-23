import { createContext, useContext } from "react";
import { useWorkers } from "./hooks/useWorkersHook.js";

const WorkerContext = createContext(null);

export function WorkerProvider({ children }) {
  const workers = useWorkers();
  
  return (
    <WorkerContext.Provider value={workers}>
      {children}
    </WorkerContext.Provider>
  );
}

export function useWorkerActions() {
  const ctx = useContext(WorkerContext);
  if (!ctx) throw new Error("useWorkerActions must be used within WorkerProvider");
  return ctx;
}