import { useCallback, useContext } from "react";
import { useStore } from './store.js';
import { useWorkerActions } from "./WorkerContext.js";

export default function ConfigModel() {
    const config = useStore(s => s.config);
    const nodes = useStore(s => s.nodes);
    const edges = useStore(s => s.edges);
    const workerState = useStore(s => s.workerState);
    const mlWorkerState = useStore(s => s.mlWorkerState);
    const setConfigMenu = useStore(s => s.setConfigMenu);
    const setConfig = useStore(s => s.setConfig);

    const ctx = useWorkerActions();
    console.log(ctx);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        const val =
            type === "number" || type === "range" || type === "select-one"
                ? parseFloat(value)
                : type === "checkbox"
                    ? checked
                    : value;
        setConfig({ [name]: val });
    };

    const onRun = useCallback(() => {
        setConfigMenu(false);
        ctx.updatePositions(nodes);
    }, [nodes, config]);

    const handleMLRun = useCallback(() => {
        ctx.mlUpdatePositions(nodes);
    }, [nodes, config]);

    const updatedEdges = useCallback(() => {
        ctx.updatedEdges();
    })

    return (
        <div className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-40 flex justify-center items-center z-50">
            <div className="bg-gray-900 p-4 rounded shadow-lg max-w-xl w-full max-h-xl">
                <h2 className="text-white text-xl font-bold mb-2">Auto Group Nodes Tool</h2>

                <p>Select number of clusters notes should be in</p>
                <select
                    className="w-full bg-gray-800 border p-3 mb-4 mt-2 text-white rounded"
                    type="number"
                    value={config.k}
                    onChange={handleChange}
                    name="k"
                >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((num) => (
                        <option key={num} value={num}>
                            {num}
                        </option>
                    ))}
                </select>

                <p className="text-white mb-1">Select how fast nodes should move apart</p>
                <input
                    type="range"
                    className="w-full bg-gray-800 border p-3 mb-1 text-white rounded"
                    value={config.lambda}
                    min="0.05"
                    max="10"
                    step="0.05"
                    name="lambda"
                    onChange={handleChange}
                />
                <p className="text-white mb-6">Current Lambda: {config.lambda}</p>

                <p className="text-white mb-1">Select how hard to nudge nodes:</p>
                <input
                    type="number"
                    className="w-full bg-gray-800 border p-3 mb-1 text-white rounded"
                    value={config.alpha}
                    min="0.05"
                    max="10"
                    step="any"
                    name="alpha"
                    onChange={handleChange}
                />

                <p className="text-white mb-1 mt-6">Select number of steps to run algorithm</p>
                <input
                    type="range"
                    className="w-full bg-gray-800 border p-3 mb-4 text-white rounded"
                    value={config.steps}
                    min="1"
                    max="200"
                    step="1"
                    name="steps"
                    onChange={handleChange}
                />
                <p className="text-white mb-6">Current Steps: {config.steps}</p>

                <div className="mt-4 flex justify-end">
                    <button
                        className="text-white bg-green-500 px-3 py-1 ml-4 hover:bg-green-600 transition rounded disabled:opacity-50"
                        onClick={onRun}
                        disabled={workerState === 'busy'}
                    >
                        {workerState === 'busy' ? 'Running...' : 'Run'}
                    </button>
                    <button
                        className="text-gray-300 bg-gray-700 px-3 py-1 ml-4 hover:bg-gray-800 transition rounded"
                        onClick={() => setConfigMenu(false)}
                    >
                        Close
                    </button>
                </div>
                {mlWorkerState !== "not-loaded" && mlWorkerState !== "loading" &&
                    <>
                        <p className="text-white mb-6">Use Embeddings for update:</p>
                        <label className="flex items-center text-white mb-6">
                            <input
                                type="checkbox"
                                className="mr-2"
                                checked={config.useEmbeddings || false}
                                name="useEmbeddings"
                                onChange={handleChange}
                            />
                            Enable Embeddings
                        </label>
                    </>
                }

                <p>ML Worker State: {mlWorkerState}</p>
                {mlWorkerState == "not-loaded" && <>
                    <p className="text-white mb-6">Load ML Worker</p>
                    <div className="mt-4 flex justify-end">
                        <button
                            className="text-white bg-green-500 px-3 py-1 ml-4 hover:bg-green-600 transition rounded disabled:opacity-50"
                            onClick={ctx.loadMLWorker}
                            disabled={mlWorkerState !== 'not-loaded'}
                        >
                            {mlWorkerState === 'not-loaded' ? 'Load' : 'mlWorkerState' === "loading" ? "loading..." : "busy"}
                        </button>
                    </div>
                    <p>load model pls {mlWorkerState}</p>
                </>}
                {(mlWorkerState === "ready" || mlWorkerState === "embedded") && <>

                    <p className="text-white mb-6">Run ML Worker</p>
                    <div className="mt-4 flex justify-end">
                        <button
                            className="text-white bg-green-500 px-3 py-1 ml-4 hover:bg-green-600 transition rounded disabled:opacity-50"
                            onClick={handleMLRun}
                            disabled={mlWorkerState !== 'embedded' && mlWorkerState !== 'ready'}
                        >
                            Run
                        </button>
                    </div>
                </>}
                {(mlWorkerState === "embedded") && <>

                    <p className="text-white mb-6">Auto Add Edges</p>
                    <div className="mt-4 flex justify-end">
                        <button
                            className="text-white bg-green-500 px-3 py-1 ml-4 hover:bg-green-600 transition rounded disabled:opacity-50"
                            onClick={updatedEdges}
                        >
                            Update Edges
                        </button>
                    </div>
                    <p>Select number Edges to Add</p>
                    <input
                        type="range"
                        className="w-full bg-gray-800 border p-3 mb-4 text-white rounded"
                        value={config.numEdges}
                        min="1"
                        max="30"
                        step="1"
                        name="numEdges"
                        onChange={handleChange}
                    />
                    <p className="text-white mb-6">Current number of Edges: {config.numEdges}</p>
                </>}
                {mlWorkerState === "embedded" && <>
                    <p>Embeddings loaded</p>
                </>}
            </div>
        </div>
    );
};