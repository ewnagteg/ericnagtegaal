import { useState, useEffect } from 'react';
import Fuse from 'fuse.js';
import { useStore } from '../store.js';

export default function useNodeSearch() {
    const [searchValue, setSearchValue] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [fuse, setFuse] = useState(null);
    const {
        nodes
    } = useStore();

    useEffect(() => {
        if (nodes.length > 0) {
            const newFuse = new Fuse(nodes, {
                keys: ["data.notes", "data.label"],
                threshold: 0.2,
                includeMatches: true
            });
            setFuse(newFuse);
        }
    }, [nodes]);

    const handleSearch = (e) => {
        const value = e.target.value;
        setSearchValue(value);
        
        if (fuse && value) {
            setSearchResults(fuse.search(value, { limit: 3 }));
        } else {
            setSearchResults([]);
        }
    };

    const resetSearch = () => {
        setSearchValue("");
        setSearchResults([]);
    };

    return {
        searchValue,
        searchResults,
        fuse,
        handleSearch,
        resetSearch
    };
}