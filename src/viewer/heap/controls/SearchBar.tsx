import { ChangeEvent, Dispatch, SetStateAction } from 'react';

export interface SearchBarProps {
    searchQuery: string;
    setSearchQuery: Dispatch<SetStateAction<string>>;
}

export default function SearchBar({
    searchQuery,
    setSearchQuery,
}: SearchBarProps) {
    function onQueryChanged(e: ChangeEvent<HTMLInputElement>) {
        setSearchQuery(e.target.value);
    }

    return (
        <input
            className="searchbar"
            type="text"
            placeholder="Search types..."
            aria-label="Search types"
            value={searchQuery}
            onChange={onQueryChanged}
        ></input>
    );
}
