import {
    faChevronDown,
    faChevronRight,
    faMinusSquare,
    faPlusSquare,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode, useEffect, useState } from 'react';
import { valueType } from '../../../util/format';
import MetadataSearch from '../MetadataSearch';

/** A nested configuration object, e.g. the parsed contents of a config file. */
type ConfigObject = Record<string, unknown>;

/** A `[key, value]` pair from a {@link ConfigObject}. */
type ConfigEntry = [string, unknown];

/** An "expand all" / "collapse all" request. */
interface ExpandRequest {
    open: boolean;
    /** Incremented on every request, so repeated requests are still seen. */
    version: number;
}

/** State shared by every branch of a configuration tree. */
interface TreeControl {
    /** The current search query, trimmed and lower-cased. */
    query: string;
    expand: ExpandRequest;
}

/** A folder of config files, e.g. `paper/` containing `global.yml`. */
interface ConfigFolder {
    name: string;
    files: ConfigEntry[];
}

/** The top-level entries of the browsed data, grouped by how they render. */
interface GroupedEntries {
    /** Plain values, shown together in a single card. */
    scalars: ConfigEntry[];
    /** Config files with settings, each shown as its own card. */
    sections: ConfigEntry[];
    /** Config files without settings, listed on one line. */
    emptySections: ConfigEntry[];
    folders: ConfigFolder[];
}

/** Marker key written into config files (e.g. by Paper); not a setting. */
const VERSION_KEY = '_version';

const NO_CONTROL: TreeControl = {
    query: '',
    expand: { open: false, version: 0 },
};

export interface ConfigurationBrowserProps {
    data: Record<string, any>;
    description: ReactNode;
}

/**
 * Browsable, searchable view of a nested configuration object. Each top-level
 * object (e.g. a config file) is shown as a collapsible card.
 */
export function ConfigurationBrowser({
    data,
    description,
}: ConfigurationBrowserProps) {
    const [search, setSearch] = useState('');
    const [expand, setExpand] = useState<ExpandRequest>(NO_CONTROL.expand);

    const query = search.trim().toLowerCase();
    const control: TreeControl = { query, expand };

    const entries = Object.entries(data).filter(([key, value]) =>
        entryMatches(key, value, query)
    );
    const { scalars, sections, emptySections, folders } = groupEntries(
        entries,
        query
    );

    const requestExpand = (open: boolean) =>
        setExpand(prev => ({ open, version: prev.version + 1 }));

    return (
        <div className="md-tab configurations">
            <p className="md-intro">{description}</p>
            <div className="config-toolbar">
                <MetadataSearch
                    value={search}
                    onChange={setSearch}
                    placeholder="Search keys and values…"
                />
                <div className="md-segmented">
                    <button onClick={() => requestExpand(true)}>
                        <FontAwesomeIcon icon={faPlusSquare} />
                        Expand all
                    </button>
                    <button onClick={() => requestExpand(false)}>
                        <FontAwesomeIcon icon={faMinusSquare} />
                        Collapse all
                    </button>
                </div>
            </div>

            {query && entries.length === 0 && (
                <p className="md-muted">
                    Nothing matches &quot;{search.trim()}&quot;.
                </p>
            )}

            {scalars.length > 0 && (
                <div className="md-card config-card">
                    <ConfigurationObject
                        data={Object.fromEntries(scalars)}
                        control={control}
                    />
                </div>
            )}

            <ConfigSections files={sections} control={control} />
            <EmptyConfigs files={emptySections} query={query} />

            {folders.map(folder => (
                <FolderSection
                    key={folder.name}
                    folder={folder}
                    control={control}
                />
            ))}
        </div>
    );
}

export interface ConfigurationObjectProps {
    data: Record<string, any>;
    control?: TreeControl;
}

/** A nested list of the (matching) keys and values in a config object. */
export default function ConfigurationObject({
    data,
    control = NO_CONTROL,
}: ConfigurationObjectProps) {
    const entries = Object.entries(data).filter(([key, value]) =>
        entryMatches(key, value, control.query)
    );
    return (
        <ul>
            {entries.map(([name, value]) =>
                isObject(value) ? (
                    <ObjectValue
                        key={name}
                        name={name}
                        value={value}
                        control={control}
                    />
                ) : (
                    <ScalarValue
                        key={name}
                        name={name}
                        value={value}
                        query={control.query}
                    />
                )
            )}
        </ul>
    );
}

interface FolderSectionProps {
    folder: ConfigFolder;
    control: TreeControl;
}

/** A titled group of config file cards. */
function FolderSection({ folder, control }: FolderSectionProps) {
    const { name, files } = folder;
    const { query } = control;
    // if the folder name matches, show its files unfiltered
    const filesControl = matches(name, query) ? clearQuery(control) : control;

    return (
        <section className="config-folder">
            <h3 className="md-section-title">
                <Highlight text={name} query={query} />
                <span className="md-count">{plural(files.length, 'file')}</span>
            </h3>
            <ConfigSections
                files={files.filter(([, value]) => !isEmptyConfig(value))}
                control={filesControl}
            />
            <EmptyConfigs
                files={files.filter(([, value]) => isEmptyConfig(value))}
                query={query}
            />
        </section>
    );
}

interface ConfigSectionsProps {
    files: ConfigEntry[];
    control: TreeControl;
}

function ConfigSections({ files, control }: ConfigSectionsProps) {
    return (
        <>
            {files.map(([name, value]) => (
                <ConfigSection
                    key={name}
                    name={name}
                    value={value as ConfigObject}
                    control={control}
                />
            ))}
        </>
    );
}

interface BranchProps {
    name: string;
    value: ConfigObject;
    control: TreeControl;
}

/** A collapsible card for a single config file. */
function ConfigSection({ name, value, control }: BranchProps) {
    const { isOpen, toggle, childControl } = useBranch(name, control);

    return (
        <div className="md-card config-card">
            <button
                className="config-card-header"
                onClick={toggle}
                aria-expanded={isOpen}
            >
                <FontAwesomeIcon
                    icon={isOpen ? faChevronDown : faChevronRight}
                />
                <span className="config-card-name">
                    <Highlight text={name} query={control.query} />
                </span>
                <span className="md-muted">
                    {plural(settingKeys(value).length, 'key')}
                </span>
            </button>
            {isOpen && (
                <ConfigurationObject data={value} control={childControl} />
            )}
        </div>
    );
}

/** A collapsible nested object within a config tree. */
function ObjectValue({ name, value, control }: BranchProps) {
    const { isOpen, toggle, childControl } = useBranch(name, control);

    return (
        <li>
            <span
                className="config-branch"
                style={{ cursor: 'pointer' }}
                onClick={toggle}
            >
                <Highlight text={name} query={control.query} />{' '}
                <FontAwesomeIcon icon={isOpen ? faMinusSquare : faPlusSquare} />
            </span>
            {isOpen && (
                <ConfigurationObject data={value} control={childControl} />
            )}
        </li>
    );
}

interface ScalarValueProps {
    name: string;
    value: unknown;
    query: string;
}

/** A `key: value` line, with the value coloured by its type. */
function ScalarValue({ name, value, query }: ScalarValueProps) {
    return (
        <li>
            <Highlight text={name} query={query} />:{' '}
            <span className={`md-value-${valueType(value)}`}>
                <Highlight text={String(value)} query={query} />
            </span>
        </li>
    );
}

interface EmptyConfigsProps {
    files: ConfigEntry[];
    query: string;
}

/** One muted line listing config files that have no settings. */
function EmptyConfigs({ files, query }: EmptyConfigsProps) {
    if (files.length === 0) {
        return null;
    }
    return (
        <p className="md-muted config-empty">
            No settings in{' '}
            {files.map(([file], i) => (
                <span key={file}>
                    {i > 0 && ', '}
                    <Highlight text={file} query={query} />
                </span>
            ))}
        </p>
    );
}

interface HighlightProps {
    text: string;
    query: string;
}

/** Renders `text`, highlighting the first case-insensitive match of `query`. */
function Highlight({ text, query }: HighlightProps) {
    // match against the original text (not a lower-cased copy) so the
    // indices line up
    const match = query
        ? new RegExp(escapeRegExp(query), 'i').exec(text)
        : null;
    if (!match) {
        return <>{text}</>;
    }

    const start = match.index;
    const end = start + match[0].length;
    return (
        <>
            {text.substring(0, start)}
            <span className="config-match">{text.substring(start, end)}</span>
            {text.substring(end)}
        </>
    );
}

interface BranchState {
    isOpen: boolean;
    toggle: () => void;
    /** The control to pass to this branch's children. */
    childControl: TreeControl;
}

/**
 * State for a collapsible, named branch of the tree.
 *
 * While searching, a branch that leads to a match is opened automatically. If
 * the branch's own name matches, it is left closed (the match is visible
 * already) and, once opened, its children are shown unfiltered.
 */
function useBranch(name: string, control: TreeControl): BranchState {
    const nameMatches = matches(name, control.query);
    const forcedOpen = !!control.query && !nameMatches;
    const [isOpen, toggle] = useOpenState(control, forcedOpen);
    const childControl = nameMatches ? clearQuery(control) : control;
    return { isOpen, toggle, childControl };
}

/**
 * Open state for a branch. It follows "expand all" / "collapse all" requests,
 * and is forced open while searching if it leads to a match, unless the user
 * collapses it for the current query.
 */
function useOpenState(
    control: TreeControl,
    forcedOpen: boolean
): [isOpen: boolean, toggle: () => void] {
    const { query } = control;
    const { open: requestedOpen, version } = control.expand;

    const [open, setOpen] = useState(requestedOpen);
    // the query the user collapsed this branch for, overriding `forcedOpen`
    const [closedForQuery, setClosedForQuery] = useState<string | null>(null);

    useEffect(() => {
        if (version > 0) {
            setOpen(requestedOpen);
            setClosedForQuery(requestedOpen ? null : query);
        }
        // only respond to new expand/collapse requests
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestedOpen, version]);

    const isOpen = open || (forcedOpen && closedForQuery !== query);

    const toggle = () => {
        if (isOpen) {
            setOpen(false);
            if (forcedOpen) {
                setClosedForQuery(query);
            }
        } else {
            setOpen(true);
            setClosedForQuery(null);
        }
    };

    return [isOpen, toggle];
}

/**
 * Sorts the (already filtered) top-level entries into the groups they are
 * rendered as.
 */
function groupEntries(entries: ConfigEntry[], query: string): GroupedEntries {
    const groups: GroupedEntries = {
        scalars: [],
        sections: [],
        emptySections: [],
        folders: [],
    };

    for (const entry of entries) {
        const [key, value] = entry;
        if (!isObject(value)) {
            groups.scalars.push(entry);
        } else if (isFolder(key, value)) {
            groups.folders.push({
                name: key,
                // if the folder name matches, show all of its files
                files: Object.entries(value).filter(
                    ([file, fileValue]) =>
                        matches(key, query) ||
                        entryMatches(file, fileValue, query)
                ),
            });
        } else if (isEmptyConfig(value)) {
            groups.emptySections.push(entry);
        } else {
            groups.sections.push(entry);
        }
    }

    return groups;
}

function isObject(value: unknown): value is ConfigObject {
    return typeof value === 'object' && value !== null;
}

/**
 * A top-level key like "paper/" whose children are all objects is a folder of
 * config files (e.g. paper/global.yml), so each child gets its own card.
 */
function isFolder(key: string, value: ConfigObject): boolean {
    const children = Object.values(value);
    return key.endsWith('/') && children.length > 0 && children.every(isObject);
}

/** The keys of a config file, without the `_version` marker. */
function settingKeys(value: ConfigObject): string[] {
    return Object.keys(value).filter(key => key !== VERSION_KEY);
}

/**
 * A config file with no settings of its own: nothing, or only the `_version`
 * marker that e.g. Paper writes into every per-world file.
 */
function isEmptyConfig(value: unknown): boolean {
    return isObject(value) && settingKeys(value).length === 0;
}

/** Does `text` contain `query`? An empty query matches everything. */
function matches(text: string, query: string): boolean {
    return !query || text.toLowerCase().includes(query);
}

/** Does this entry (its key, scalar value, or any descendant) match? */
function entryMatches(key: string, value: unknown, query: string): boolean {
    if (!query) return true;
    // the _version marker isn't a setting, so it shouldn't produce matches
    if (key === VERSION_KEY) return false;
    if (matches(key, query)) return true;
    if (isObject(value)) {
        return Object.entries(value).some(([k, v]) =>
            entryMatches(k, v, query)
        );
    }
    return matches(String(value), query);
}

/** A copy of `control` that no longer filters by the search query. */
function clearQuery(control: TreeControl): TreeControl {
    return { ...control, query: '' };
}

function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function plural(count: number, noun: string): string {
    return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
