import { useCallback } from 'react';
import { fetchWithAuth, fetchWithAuthPost } from "../../../api/fetchWithAuth";
import { useStore } from '../store.js';

export default function useNotesData(getAccessTokenSilently, setMessage) {
    const nodes = useStore((s) => s.nodes);
    const edges = useStore((s) => s.edges);
    const setNodes = useStore((s) => s.setNodes);
    const setEdges = useStore((s) => s.setEdges);

    const saveNotes = useCallback(async () => {
        try {
            setMessage("Saving...");
            const data = {
                nodes: nodes.map(node => ({
                    id: node.id,
                    label: node.data.label,
                    notes: node.data.notes,
                    position: node.position,
                })),
                edges: edges,
            };

            await fetchWithAuthPost({ getAccessTokenSilently, url: "/notes", body: data });
            setMessage("Saved Notes");
        } catch (error) {
            console.error("Failed to save notes:", error);
            setMessage("Failed to save notes");
        }
    }, [nodes, edges, getAccessTokenSilently, setMessage]);

    const loadNotes = useCallback(async () => {
        try {
            const data = await fetchWithAuth({
                getAccessTokenSilently,
                url: "/notes",
            });

            // Handle potential JSON string vs Object issues from API
            const rawNodes = typeof data.nodes === 'string' ? JSON.parse(data.nodes) : data.nodes;
            const rawEdges = typeof data.edges === 'string' ? JSON.parse(data.edges) : data.edges;

            // 2. Use the store's setters directly
            setNodes(rawNodes.map((note) => ({
                id: note.id,
                type: 'default', // Good practice to ensure a type exists
                position: { x: note.position.x, y: note.position.y },
                data: { label: note.label, notes: note.notes },
            })));

            setEdges(rawEdges.map((edge) => ({
                id: edge.id,
                source: edge.source,
                target: edge.target,
            })));
            
            setMessage("Notes loaded");
        } catch (error) {
            console.error("Failed to load notes:", error);
            setMessage("Failed to load notes");
        }
    }, [getAccessTokenSilently, setMessage, setNodes, setEdges]); // Add setters to dependencies

    return { saveNotes, loadNotes };
}