import { useStore } from '../store.js';
import { useEffect, useCallback, useRef } from "react";

function cosSim(v1, v2) {
    const mv1 = Math.sqrt(dot(v1, v1));
    const mv2 = Math.sqrt(dot(v2, v2));
    if (!mv1 || !mv2)
        return 0;
    return dot(v1, v2) / (mv1 * mv2);
}

function dot(v1, v2) {
    let s = 0;
    for (let i = 0; i < v1.length; i++) {
        s += v1[i] * v2[i];
    }
    return s;
}


export function useWorkers() {
    const tfidfRef = useRef(null);
    const mlRef = useRef(null);


    const setWorkerState = useStore(s => s.setWorkerState);
    const setMLWorkerState = useStore(s => s.setMLWorkerState);
    const setEdges = useStore(s => s.setEdges);
    const setEmbeddings = useStore(s => s.setEmbeddings);
    const embeddings = useStore(s => s.embeddings);

    useEffect(() => {
        const {
            setWorkerState, setMLWorkerState, setNodes
        } = useStore.getState();
        const worker = new Worker("tfidfworker.js");
        const mlWorker = new Worker('worker.js', { type: 'module' });

        mlWorker.onmessage = function (e) {
            if (e.data.status === "loading") {
                console.log("Loading model:", e.data.progress);
            } else if (e.data.status === "result") {
                console.log("Result:", e.data.result);
                setEmbeddings(e.data.output.embedding);
                setMLWorkerState("embedded")
            } else if (e.data.status === "loaded") {
                console.log("Model loaded successfully");
                setMLWorkerState("ready")
            } else {
                console.log(e.data);
            }
        };

        worker.onmessage = (e) => {
            if (e.data.type === "result") {
                const positionsMap = e.data.data;

                useStore.setState(state => ({
                    workerState: "ready",
                    nodes: state.nodes.map(node => ({
                        ...node,
                        position: e.data.data[node.id] || node.position,
                    }))
                }));
            }
        };

        tfidfRef.current = worker;
        mlRef.current = mlWorker;
        setWorkerState('ready');
        return () => {
            tfidfRef.current.terminate();
            mlRef.current.terminate();
        };
    }, []);

    const loadMLWorker = useCallback(() => {
        const mlWorkerState = useStore.getState().mlWorkerState;
        if (mlWorkerState !== "not-loaded") return;
        setMLWorkerState("loading");
        console.log('loading worker');
        console.log(mlRef);
        mlRef.current.postMessage({ task: "load" });
    }, []);


    const updatePositions = useCallback(() => {
        const { nodes, config, embeddings, workerState } = useStore.getState();
        console.log('running worker current state: ' + workerState);
        if (tfidfRef.current && workerState === "ready") {
            const message = {
                type: "process",
                data: JSON.stringify(nodes),
                config: config,
                ...(config.useEmbeddings && { embeddings })
            };

            tfidfRef.current.postMessage(message);
            setWorkerState("busy");
        }
    }, []);

    const mlUpdatePositions = useCallback(() => {
        const {
            mlWorkerState, config, nodes, setMLWorkerState
        } = useStore.getState();
        if (mlRef.current && (mlWorkerState === "ready" || mlWorkerState === "embedded")) {
            mlRef.current.postMessage({
                task: "process",
                data: JSON.stringify(nodes),
                config: config
            });
            setMLWorkerState("busy");
        }
    }, []);

    const updatedEdges = useCallback(() => {
        const { nodes, config, embeddings, edges } = useStore.getState();

        const uniqueNodes = Array.from(
            new Map(nodes.map((node) => [node.id, node])).values()
        );

        let bestEdges = new Array(uniqueNodes.length).fill(0);
        let bestScores = new Array(uniqueNodes.length).fill(0);

        for (let j = 0; j < uniqueNodes.length; j++) {
            for (let i = j + 1; i < uniqueNodes.length; i++) {
                let score = cosSim(embeddings[uniqueNodes[j].id], embeddings[uniqueNodes[i].id]);
                if (score > bestScores[j]) {
                    bestScores[j] = score;
                    bestEdges[j] = i;
                    bestScores[i] = score;
                    bestEdges[i] = j;
                }
            }
        }
        console.log("Best edges:", bestEdges, bestScores);
        const n = config.numEdges < uniqueNodes.length - 1 ? config.numEdges : uniqueNodes.length - 1;
        const edgesWithScores = bestEdges.map((i, j) => ({
            j, i, score: bestScores[j],
        }));
        edgesWithScores.sort((a, b) => b.score - a.score);
        const best = [];

        const connectedPairs = new Set();

        for (const edge of edgesWithScores) {
            const pairKey = `${Math.min(edge.j, edge.i)}-${Math.max(edge.j, edge.i)}`;
            if (!connectedPairs.has(pairKey)) {
                connectedPairs.add(pairKey);
                best.push(edge);
                if (best.length >= n) break;
            }
        }

        const existingEdgeIds = new Set(edges.map((edge) => edge.id));
        if (false) {
            console.log("\nbreak\n");
            for (const node of best) {
                console.log(`Edge from ${uniqueNodes[node.j].id} to ${uniqueNodes[node.i].id} with score ${node.score}`);
                console.log(`Node ${uniqueNodes[node.j].id}: Notes: ${uniqueNodes[node.j].data.notes}, Embedding: ${embeddings[uniqueNodes[node.j].id][0]}`);
                console.log(`Node ${uniqueNodes[node.i].id}: Notes: ${uniqueNodes[node.i].data.notes}, Embedding: ${embeddings[uniqueNodes[node.j].id][0]}`);
            }
        }
        const newEdges = best
            .map(({ j, i, score }) => ({
                id: `e${j}-${i}`,
                source: uniqueNodes[j].id,
                target: uniqueNodes[i].id,
            }))
            .filter((edge) => !existingEdgeIds.has(edge.id));

        setEdges(newEdges);
    });

    return { loadMLWorker, updatePositions, mlUpdatePositions, updatedEdges };
}