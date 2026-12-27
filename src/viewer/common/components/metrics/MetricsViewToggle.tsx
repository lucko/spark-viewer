import classNames from 'classnames';

export type MetricsViewMode = 'split' | 'combined';

export interface MetricsViewToggleProps {
    value: MetricsViewMode;
    onChange: (value: MetricsViewMode) => void;
}

export default function MetricsViewToggle({
    value,
    onChange,
}: MetricsViewToggleProps) {
    return (
        <div
            className="metrics-view-toggle"
            role="group"
            aria-label="Metrics view"
        >
            <button
                type="button"
                className={classNames({ toggled: value === 'split' })}
                aria-pressed={value === 'split'}
                title="Show each metric in its own chart"
                onClick={() => onChange('split')}
            >
                Detailed
            </button>
            <button
                type="button"
                className={classNames({ toggled: value === 'combined' })}
                aria-pressed={value === 'combined'}
                title="Combine metrics into a single chart"
                onClick={() => onChange('combined')}
            >
                Combined
            </button>
        </div>
    );
}
