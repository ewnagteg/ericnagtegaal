import { create } from 'zustand';
import { applyNodeChanges, applyEdgeChanges } from '@xyflow/react';

export const useStore = create((set, get) => ({
    nodes: [],
    edges: [],
    search: false,
    config: { k: 2, lambda: 0.05, steps: 10, alpha: 6, numEdges: 10, useEmbeddings: false },
    embeddings: [],

    configMenu: false,
    selectedNode: null,
    selectedEdges: [],
    worker: null,
    workerState: 'loading',
    mlWorker: null,
    mlWorkerState: 'not-loaded',


    setNodes: (nodes) => {
        const nextNodes = typeof nodes === 'function' ? nodes(get().nodes) : nodes;
        console.log('Nodes updated:', nextNodes);
        set({ nodes: nextNodes });
    },

    setEdges: (edges) => {
        const nextEdges = typeof edges === 'function' ? edges(get().edges) : edges;
        console.log('Edges updated:', nextEdges);
        set({ edges: nextEdges });
    },


    setWorkerState: (state) => set({ workerState: state }),
    setMLWorkerState: (state) => set({ mlWorkerState: state }),
    setEmbeddings: (embeddings) => set((state) => ({
        embeddings: embeddings
    })),
    
    setSearch: (search) => set({ search }),
    setConfig: (update) => {
        set((state) => ({
            config: {
                ...state.config,
                ...(typeof update === 'function' ? update(state.config) : update)
            }
        }));
    },
    setConfigMenu: (configMenu) => set({ configMenu: configMenu }),

    setSelectedNode: (selectedNode) => set({ selectedNode: selectedNode }),
    setSelectedEdges: (ids) => set({ selectedEdges: ids }),

    onNodesChanges: (changes) => {
        set({
            nodes: applyNodeChanges(changes, get().nodes),
        });
    },

    onEdgesChange: (changes) => {
        set({
            edges: applyEdgeChanges(changes, get().edges),
        });
    },
    onNodeClick: (_, node) => {
        set({ selectedNode: node });
    },

    onConnect: (connection) => set({ edges: addEdge(connection, get().edges) }),

    handleDelete: (nodeId) => {
        set((state) => ({
            nodes: state.nodes.filter((node) => node.id !== nodeId),
            edges: state.edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
        }));
    },

    handleApply: (updatedNode) => {
        set((state) => ({
            nodes: state.nodes.map((node) =>
                node.id === updatedNode.id ? updatedNode : node
            ),
        }));
    },

    loadNotes: async (getAccessTokenSilently, setMessage) => {
        try {
            const data = await fetchWithAuth({ getAccessTokenSilently, url: "/notes" });

            const rawNodes = typeof data.nodes === 'string' ? JSON.parse(data.nodes) : data.nodes;
            const rawEdges = typeof data.edges === 'string' ? JSON.parse(data.edges) : data.edges;

            set({
                nodes: rawNodes.map(n => ({
                    id: n.id,
                    position: n.position,
                    data: { label: n.label, notes: n.notes }
                })),
                edges: rawEdges
            });
            setMessage("Notes loaded!");
        } catch (error) {
            console.error(error);
            setMessage("Load failed");
        }
    },

    saveNotes: async (getAccessTokenSilently, setMessage) => {
        try {
            setMessage("Saving...");
            const { nodes, edges } = get();

            const body = {
                nodes: nodes.map(node => ({
                    id: node.id,
                    label: node.data.label,
                    notes: node.data.notes,
                    position: node.position,
                })),
                edges: edges,
            };

            await fetchWithAuthPost({ getAccessTokenSilently, url: "/notes", body });
            setMessage("Saved successfully");
        } catch (error) {
            console.error(error);
            setMessage("Save failed");
        }
    },
}));