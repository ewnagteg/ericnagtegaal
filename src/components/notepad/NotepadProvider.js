import { ReactFlowProvider } from "@xyflow/react";
import Notepad from "./Notepad.js";
import { WorkerProvider } from "./WorkerContext.js";

export default function NotepadProvider() {
  return (
    <ReactFlowProvider>
      <WorkerProvider>
        <Notepad />
      </WorkerProvider>
    </ReactFlowProvider>
  );
}