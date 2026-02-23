import React, { useEffect, useState, useCallback, useRef } from "react";
import {
    Background,
    Controls,
    ReactFlow,
    useReactFlow,
    useOnSelectionChange,
    addEdge,
    MarkerType
} from "@xyflow/react";
import Notepadnav from "./Notepadnav.js";
import "@xyflow/react/dist/style.css";
import { useAuth0 } from "@auth0/auth0-react";
import { useMessage } from "../MessageProvider.js";
import SearchModal from "./SearchModal.js";
import EditNodeModel from "./EditNodeModel.js";
import ConfigModel from "./ConfigModel.js";
import useNotesData from "./hooks/useNotesData.js";
import { useStore } from './store.js';

const defaultEdgeOptions = {
    markerEnd: {
        type: MarkerType.ArrowClosed,
        color: '#b1b1b7',
    },
    selectable: true,
};

export default function Notepad() {
    const { getAccessTokenSilently, isAuthenticated } = useAuth0();
    const { setMessage } = useMessage();
    const { setViewport } = useReactFlow();
    
    const {
        nodes, edges, onNodesChanges, onEdgesChange,
        configMenu, setConfigMenu, setNodes, setEdges, search, setSearch
    } = useStore();

    const [selectedEdges, setSelectedEdges] = useState([]);
    const selectedNode = useStore((state) => state.selectedNode);
    const setSelectedNode = useStore((state) => state.setSelectedNode);

    const { saveNotes, loadNotes } = useNotesData(getAccessTokenSilently, setMessage);
    const stateRef = useRef({}); // needed for capturing keys

    useEffect(() => {
        const handleKeyDown = (event) => {
            const state = useStore.getState(); // Fresh state without refs!

            if (event.key === "Delete" || event.key === "Backspace") {
                setEdges((eds) => eds.filter(e => !state.selectedEdges.includes(e.id)));
            } else if (event.key === "Escape") {
                if (state.configMenu) setConfigMenu(false);
                if (state.search) setSearch(false);
                if (state.selectedNode) setSelectedNode(null);
            } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
                if (!state.search && !state.configMenu && !state.selectedNode) {
                    event.preventDefault();
                    setSearch(true);
                }
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);

    useOnSelectionChange({
        onChange: (({ nodes, edges }) => {
            setSelectedEdges(edges.map((edge) => edge.id));
        })
    });

    useEffect(() => {
        stateRef.current = {
            search,
            configMenu,
            selectedNode,
            selectedEdges
        };
    }, [search, configMenu, selectedNode, selectedEdges]);

    useEffect(() => {
        setMessage(
            <div>
                <h2 className="text-lg font-bold">About</h2>
                <p>This is a basic notepad made with react flow.
                    You can create/edit notes and position them in 2d.
                    Notes will not save until you click save in nav bar.
                    Update Node graph will use K-means with tf idf to cluster your notes,
                    it uses a sort of particle sim to position nodes in 2d space.</p>
            </div>
        );
    }, [setMessage]);

    useEffect(() => {
        if (isAuthenticated) {
            loadNotes(setNodes, setEdges);
        }
    }, [isAuthenticated, loadNotes]);

    useEffect(() => {
        const handleKeyDown = (event) => {
            const { search, configMenu, selectedNode, selectedEdges } = stateRef.current;

            if (event.key === "Delete" || event.key === "Backspace") {
                setEdges((edges) =>
                    edges.filter(
                        (edge) => !selectedEdges.some((id) => id === edge.id)
                    )
                );
            }
            else if (event.key === "Escape") {
                if (configMenu) setConfigMenu(false);
                if (search) setSearch(false);
                if (selectedNode) setSelectedNode(null);
            }
            else if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "f" &&
                !search &&
                !configMenu &&
                !selectedNode
            ) {
                event.preventDefault();
                setSearch(true);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);


    const onConnect = useCallback((params) => {
        setEdges((eds) => addEdge(params, eds));
    }, [setEdges]);


    

    const onNodeClick = useStore((state) => state.onNodeClick);
    
    // this sets the viewport to center on the given x and y coordinates
    // this allows search results to center relevant node
    const onBlockOpen = useCallback((x, y) => {
        const zoom = 1.0;
        const { innerWidth, innerHeight } = window;

        const centerX = x - innerWidth / 2 / zoom;
        const centerY = y - innerHeight / 2 / zoom;

        setViewport({ x: -centerX, y: -centerY, zoom });
    }, [setViewport]);

    // creates a new note, does not save to server
    // this is just for the UI
    const newNote = useCallback(() => {
        const newNode = {
            id: `${Date.now()}`,
            position: { x: 0, y: 0 },
            data: { label: `New Note ${nodes.length + 1}`, notes: "" },
        };
        setNodes((nds) => nds.concat(newNode));
        setSelectedNode(newNode);
    }, [nodes.length]);

   
    const updateNodes = useCallback(() => {
        setConfigMenu(true);
    }, []);


    return (<main className="text-gray-400 bg-gray-900 body-font">
        <Notepadnav newNote={newNote} saveNotes={saveNotes} updateNodes={updateNodes} />
        <div style={{ width: "100vw", height: "100vh" }}>
            {/* react flow component - displays actual nodes */}
            <ReactFlow nodes={nodes}
                edges={edges}
                onNodeClick={onNodeClick}
                onNodesChange={onNodesChanges}
                onEdgesChange={onEdgesChange}
                defaultEdgeOptions={defaultEdgeOptions}
                onConnect={onConnect}
                fitView />
            <Background />
            <Controls />
            {/* allows config of k means */}
            {configMenu && (
                <ConfigModel
                />
            )}
            {/* search ui */}
            {search && !selectedNode && (
                <SearchModal
                    onBlockOpen={onBlockOpen}
                />
            )}
            {selectedNode && (
                <EditNodeModel
                />
            )}
        </div>
    </main>
    );
}
