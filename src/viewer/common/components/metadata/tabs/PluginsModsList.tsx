import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode, useState } from 'react';
import {
    PluginOrModMetadata,
    WorldStatistics_DataPack,
} from '../../../../proto/spark_pb';

export interface PluginsModsListProps {
    title: string;
    plugins: PluginOrModMetadata[];
    dataPacks: WorldStatistics_DataPack[];
}

export default function PluginsModsList({
    title,
    plugins,
    dataPacks,
}: PluginsModsListProps) {
    const [search, setSearch] = useState('');
    const query = search.trim().toLowerCase();

    const pluginFilter = useEntryFilter(plugins, query, plugin => [
        plugin.name,
        plugin.version,
        plugin.author,
        plugin.description,
    ]);
    const dataPackFilter = useEntryFilter(dataPacks, query, pack => [
        pack.name,
        pack.source,
        pack.description,
    ]);

    const total = plugins.length + dataPacks.length;
    const shown = pluginFilter.visible.length + dataPackFilter.visible.length;

    return (
        <div className="plugins-mods-list">
            <SearchBox
                search={search}
                setSearch={setSearch}
                matchCount={query ? `${shown} of ${total} match` : undefined}
            />
            <EntrySection
                title={title}
                filter={pluginFilter}
                isSearching={!!query}
                renderEntry={plugin => <PluginMod {...plugin} />}
            />
            <EntrySection
                title="Data Packs"
                filter={dataPackFilter}
                isSearching={!!query}
                renderEntry={pack => <DataPack {...pack} />}
            />
            {query && shown === 0 && (
                <p className="plugins-empty">
                    Nothing matches &quot;{search.trim()}&quot;.
                </p>
            )}
        </div>
    );
}

const SearchBox = ({
    search,
    setSearch,
    matchCount,
}: {
    search: string;
    setSearch: (search: string) => void;
    matchCount?: string;
}) => (
    <div className="plugins-search">
        <label>
            <FontAwesomeIcon icon={faSearch} />
            <input
                type="text"
                aria-label="Search plugins, mods and data packs"
                placeholder="Search plugins, mods and data packs..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                spellCheck={false}
            />
        </label>
        {matchCount && (
            <span className="plugins-search-count">{matchCount}</span>
        )}
    </div>
);

const EntrySection = <T extends Entry>({
    title,
    filter: { all, visible, showBuiltIn, toggleShowBuiltIn },
    isSearching,
    renderEntry,
}: {
    title: string;
    filter: EntryFilter<T>;
    isSearching: boolean;
    renderEntry: (entry: T) => ReactNode;
}) => {
    if (!all.length || (isSearching && !visible.length)) {
        return null;
    }
    const hasBuiltIn = all.some(entry => entry.builtIn);
    return (
        <section>
            <div className="plugins-section-header">
                <h3>
                    {title} <span className="md-muted">({visible.length})</span>
                </h3>
                {hasBuiltIn && !isSearching && (
                    <button onClick={toggleShowBuiltIn}>
                        {`${showBuiltIn ? 'Hide' : 'Show'} built-in`}
                    </button>
                )}
            </div>
            <ul>
                {visible.map(entry => (
                    <li key={entry.name}>{renderEntry(entry)}</li>
                ))}
            </ul>
        </section>
    );
};

const PluginMod = ({
    name,
    version,
    author,
    description,
    builtIn,
}: PluginOrModMetadata) => (
    <>
        <div className="entry-title">
            <span className="title">{name}</span>
            {version && (
                <span className="darker">
                    {version.startsWith('v') ? version : `v${version}`}
                </span>
            )}
            {builtIn && <span className="darker">(built-in)</span>}
        </div>
        {author && <Authors author={author} />}
        {description && <div className="entry-description">{description}</div>}
    </>
);

const DataPack = ({
    name,
    description,
    source,
    builtIn,
}: WorldStatistics_DataPack) => (
    <>
        <div className="entry-title">
            <span className="title">{name}</span>
            {source && <span className="darker">({source})</span>}
            {builtIn && <span className="darker">(built-in)</span>}
        </div>
        {description && <div className="entry-description">{description}</div>}
    </>
);

const MAX_AUTHORS = 3;

const Authors = ({ author }: { author: string }) => {
    const authors = author.split(/,\s*/).filter(Boolean);
    const extra = authors.length - MAX_AUTHORS;
    return (
        <div className="entry-authors" title={extra > 0 ? author : undefined}>
            <span className="darker">by</span>{' '}
            {authors.slice(0, MAX_AUTHORS).join(', ')}
            {extra > 0 && <span className="darker"> +{extra} more</span>}
        </div>
    );
};

interface Entry {
    name: string;
    builtIn: boolean;
}

interface EntryFilter<T extends Entry> {
    all: T[];
    visible: T[];
    showBuiltIn: boolean;
    toggleShowBuiltIn: () => void;
}

function useEntryFilter<T extends Entry>(
    entries: T[],
    query: string,
    searchableFields: (entry: T) => (string | undefined)[]
): EntryFilter<T> {
    const [showBuiltIn, setShowBuiltIn] = useState(false);
    // when searching, built-in entries are included so nothing is missed
    const visible = entries
        .filter(
            entry =>
                (query || showBuiltIn || !entry.builtIn) &&
                matchesQuery(query, searchableFields(entry))
        )
        .sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
        );
    return {
        all: entries,
        visible,
        showBuiltIn,
        toggleShowBuiltIn: () => setShowBuiltIn(show => !show),
    };
}

function matchesQuery(query: string, fields: (string | undefined)[]) {
    return !query || fields.some(field => field?.toLowerCase().includes(query));
}
