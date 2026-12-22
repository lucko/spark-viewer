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

type ConfigObject = Record<string, unknown>;
type ConfigEntry = [string, unknown];

interface ConfigTreeQuery {
    // the current search query, trimmed and lower-cased
    query: string;
    expand: ExpandRequest;
}

interface ExpandRequest {
    open: boolean;
    // incremented on every request
    version: number;
}

interface ConfigFolder {
    name: string;
    files: ConfigEntry[];
}

interface GroupedEntries {
    /** Plain values, shown together in a single card. */
    scalars: ConfigEntry[];
    /** Config files with settings, each shown as its own card. */
    sections: ConfigEntry[];
    /** Config files without settings, listed on one line. */
    emptySections: ConfigEntry[];
    folders: ConfigFolder[];
}

const VERSION_KEY = '_version';

const BLANK_QUERY: ConfigTreeQuery = {
    query: '',
    expand: { open: false, version: 0 },
};

export interface ConfigurationBrowserProps {
    data: Record<string, any>;
    description: ReactNode;
}

export function ConfigurationBrowser({
    data,
    description,
}: ConfigurationBrowserProps) {
    const [search, setSearch] = useState('');
    const [expand, setExpand] = useState<ExpandRequest>(BLANK_QUERY.expand);

    const query = search.trim().toLowerCase();
    const control: ConfigTreeQuery = { query, expand };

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
                    placeholder="Search keys and values..."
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
                        query={control}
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
    query?: ConfigTreeQuery;
}

export default function ConfigurationObject({
    data,
    query = BLANK_QUERY,
}: ConfigurationObjectProps) {
    const entries = Object.entries(data).filter(([key, value]) =>
        entryMatches(key, value, query.query)
    );
    return (
        <ul>
            {entries.map(([name, value]) =>
                isObject(value) ? (
                    <ObjectValue
                        key={name}
                        name={name}
                        value={value}
                        query={query}
                    />
                ) : (
                    <ScalarValue
                        key={name}
                        name={name}
                        value={value}
                        query={query.query}
                    />
                )
            )}
        </ul>
    );
}

interface FolderSectionProps {
    folder: ConfigFolder;
    control: ConfigTreeQuery;
}

function FolderSection({ folder, control }: FolderSectionProps) {
    const { name, files } = folder;
    const { query } = control;
    // if the folder name matches, show its files unfiltered
    const filesControl = matches(name, query) ? clearQuery(control) : control;

    return (
        <section className="config-folder">
            <h3 className="md-section-title">
                <Highlight text={name} query={query} />
                <span className="md-muted">
                    ({plural(files.length, 'file')})
                </span>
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
    control: ConfigTreeQuery;
}

function ConfigSections({ files, control }: ConfigSectionsProps) {
    return (
        <>
            {files.map(([name, value]) => (
                <ConfigSection
                    key={name}
                    name={name}
                    value={value as ConfigObject}
                    query={control}
                />
            ))}
        </>
    );
}

interface BranchProps {
    name: string;
    value: ConfigObject;
    query: ConfigTreeQuery;
}

function ConfigSection({ name, value, query }: BranchProps) {
    const { isOpen, toggle, childQuery } = useBranch(name, query);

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
                    <Highlight text={name} query={query.query} />
                </span>
                <span className="md-muted">
                    ({plural(settingKeys(value).length, 'key')})
                </span>
            </button>
            {isOpen && <ConfigurationObject data={value} query={childQuery} />}
        </div>
    );
}

function ObjectValue({ name, value, query }: BranchProps) {
    const { isOpen, toggle, childQuery } = useBranch(name, query);

    return (
        <li>
            <span
                className="config-branch"
                style={{ cursor: 'pointer' }}
                onClick={toggle}
            >
                <Highlight text={name} query={query.query} />{' '}
                <FontAwesomeIcon icon={isOpen ? faMinusSquare : faPlusSquare} />
            </span>
            {isOpen && <ConfigurationObject data={value} query={childQuery} />}
        </li>
    );
}

interface ScalarValueProps {
    name: string;
    value: unknown;
    query: string;
}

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
    childQuery: ConfigTreeQuery;
}

/**
 * State for a collapsible, named branch of the tree.
 */
function useBranch(name: string, query: ConfigTreeQuery): BranchState {
    const nameMatches = matches(name, query.query);
    const forcedOpen = !!query.query && !nameMatches;
    const [isOpen, toggle] = useOpenState(query, forcedOpen);
    const childQuery = nameMatches ? clearQuery(query) : query;
    return { isOpen, toggle, childQuery };
}

/**
 * Open state for a branch. It follows "expand all" / "collapse all" requests,
 * and is forced open while searching if it leads to a match, unless the user
 * collapses it for the current query.
 */
function useOpenState(
    query: ConfigTreeQuery,
    forcedOpen: boolean
): [isOpen: boolean, toggle: () => void] {
    const { open: requestedOpen, version } = query.expand;

    const [open, setOpen] = useState(requestedOpen);
    // the query the user collapsed this branch for, overriding `forcedOpen`
    const [closedForQuery, setClosedForQuery] = useState<string | null>(null);

    useEffect(() => {
        if (version > 0) {
            setOpen(requestedOpen);
            setClosedForQuery(requestedOpen ? null : query.query);
        }
        // only respond to new expand/collapse requests
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestedOpen, version]);

    const isOpen = open || (forcedOpen && closedForQuery !== query.query);

    const toggle = () => {
        if (isOpen) {
            setOpen(false);
            if (forcedOpen) {
                setClosedForQuery(query.query);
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

function isFolder(key: string, value: ConfigObject): boolean {
    const children = Object.values(value);
    return key.endsWith('/') && children.length > 0 && children.every(isObject);
}

function settingKeys(value: ConfigObject): string[] {
    return Object.keys(value).filter(key => key !== VERSION_KEY);
}

function isEmptyConfig(value: unknown): boolean {
    return isObject(value) && settingKeys(value).length === 0;
}

function matches(text: string, query: string): boolean {
    return !query || text.toLowerCase().includes(query);
}

function entryMatches(key: string, value: unknown, query: string): boolean {
    if (!query) return true;
    if (key === VERSION_KEY) return false;
    if (matches(key, query)) return true;
    if (isObject(value)) {
        return Object.entries(value).some(([k, v]) =>
            entryMatches(k, v, query)
        );
    }
    return matches(String(value), query);
}

function clearQuery(control: ConfigTreeQuery): ConfigTreeQuery {
    return { ...control, query: '' };
}

function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function plural(count: number, noun: string): string {
    return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
