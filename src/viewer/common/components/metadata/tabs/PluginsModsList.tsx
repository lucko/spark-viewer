import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useState } from 'react';
import {
    PluginOrModMetadata,
    WorldStatistics_DataPack,
} from '../../../../proto/spark_pb';

export interface PluginsModsListProps {
    title: string;
    plugins: PluginOrModMetadata[];
    dataPacks: WorldStatistics_DataPack[];
}

const MAX_AUTHORS = 3;

function matches(query: string, fields: (string | undefined)[]): boolean {
    return !query || fields.some(f => f?.toLowerCase().includes(query));
}

export default function PluginsModsList({
    title,
    plugins,
    dataPacks,
}: PluginsModsListProps) {
    const [search, setSearch] = useState('');
    const query = search.trim().toLowerCase();

    const [showBuiltinPlugins, setShowBuiltinPlugins] =
        useState<boolean>(false);
    const hasBuiltinPlugins = plugins.some(plugin => plugin.builtIn);

    const [showBuiltinDataPacks, setShowBuiltinDataPacks] =
        useState<boolean>(false);
    const hasBuiltinDataPacks = dataPacks.some(pack => pack.builtIn);

    // when searching, built-in entries are included so nothing is missed
    const filteredPlugins = plugins.filter(
        p =>
            (query || showBuiltinPlugins || !p.builtIn) &&
            matches(query, [p.name, p.version, p.author, p.description])
    );
    const filteredDataPacks = dataPacks.filter(
        p =>
            (query || showBuiltinDataPacks || !p.builtIn) &&
            matches(query, [p.name, p.source, p.description])
    );

    const total = plugins.length + dataPacks.length;
    const shown = filteredPlugins.length + filteredDataPacks.length;

    return (
        <div className="plugins-mods-list">
            <div className="plugins-search">
                <label>
                    <FontAwesomeIcon icon={faSearch} />
                    <input
                        type="text"
                        aria-label="Search plugins, mods and data packs"
                        placeholder="Search plugins, mods and data packs…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        spellCheck={false}
                    />
                </label>
                {query && (
                    <span className="plugins-search-count">
                        {shown} of {total} match
                    </span>
                )}
            </div>

            {!!plugins.length && (!query || !!filteredPlugins.length) && (
                <section>
                    <div className="plugins-section-header">
                        <h3>
                            {title} <span>{filteredPlugins.length}</span>
                        </h3>
                        {hasBuiltinPlugins && !query && (
                            <button
                                onClick={() =>
                                    setShowBuiltinPlugins(value => !value)
                                }
                            >
                                {showBuiltinPlugins ? 'Hide' : 'Show'} built-in
                            </button>
                        )}
                    </div>
                    <ul>
                        {filteredPlugins.map(plugin => (
                            <li key={plugin.name}>
                                <PluginMod {...plugin} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {!!dataPacks.length && (!query || !!filteredDataPacks.length) && (
                <section>
                    <div className="plugins-section-header">
                        <h3>
                            Data Packs <span>{filteredDataPacks.length}</span>
                        </h3>
                        {hasBuiltinDataPacks && !query && (
                            <button
                                onClick={() =>
                                    setShowBuiltinDataPacks(value => !value)
                                }
                            >
                                {showBuiltinDataPacks ? 'Hide' : 'Show'}{' '}
                                built-in
                            </button>
                        )}
                    </div>
                    <ul>
                        {filteredDataPacks.map(pack => (
                            <li key={pack.name}>
                                <Datapack {...pack} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {query && shown === 0 && (
                <p className="plugins-empty">
                    Nothing matches &quot;{search.trim()}&quot;.
                </p>
            )}
        </div>
    );
}

const Datapack = ({
    name,
    description,
    source,
    builtIn,
}: WorldStatistics_DataPack) => (
    <>
        <div className="entry-title">
            <span className="title">{name}</span>
            {source && <span className="darker">{source}</span>}
            {builtIn && <span className="tag">built-in</span>}
        </div>
        {description && <div className="entry-description">{description}</div>}
    </>
);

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
            {builtIn && <span className="tag">built-in</span>}
        </div>
        {author && <Authors author={author} />}
        {description && <div className="entry-description">{description}</div>}
    </>
);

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
