import classNames from 'classnames';
import { Dispatch, SetStateAction } from 'react';
import styles from '../../../style/controls.module.scss';
import SearchBar from './SearchBar';

export interface HeapToolbarProps {
    searchQuery: string;
    setSearchQuery: Dispatch<SetStateAction<string>>;
    matchCount: number;
    totalCount: number;
}

/** The toolbar directly above the heap table: search plus a match count. */
export default function HeapToolbar({
    searchQuery,
    setSearchQuery,
    matchCount,
    totalCount,
}: HeapToolbarProps) {
    return (
        <div
            className={classNames(
                styles.controls,
                styles.profilerToolbar,
                styles.heapToolbar
            )}
        >
            <div className="controls-row">
                <SearchBar
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                />
                {searchQuery.trim() && (
                    <span className="match-count" aria-live="polite">
                        {matchCount.toLocaleString()} of{' '}
                        {totalCount.toLocaleString()} types
                    </span>
                )}
            </div>
        </div>
    );
}
