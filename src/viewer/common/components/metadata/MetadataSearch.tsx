import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode } from 'react';

export interface MetadataSearchProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    /** optional text shown next to the input, e.g. "3 of 18 match" */
    status?: ReactNode;
}

/**
 * Small search/filter input used by the metadata sub-tabs.
 */
export default function MetadataSearch({
    value,
    onChange,
    placeholder,
    status,
}: MetadataSearchProps) {
    return (
        <div className="md-search">
            <label>
                <FontAwesomeIcon icon={faSearch} />
                <input
                    type="text"
                    aria-label={placeholder}
                    placeholder={placeholder}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    spellCheck={false}
                />
            </label>
            {status && <span className="md-search-status">{status}</span>}
        </div>
    );
}
