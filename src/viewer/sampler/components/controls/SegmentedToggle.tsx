import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';

export interface SegmentedOption<T> {
    value: T;
    label: string;
    icon?: IconDefinition;
}

export interface SegmentedToggleProps<T> {
    options: SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
}

/** A group of joined buttons where exactly one option is selected. */
export default function SegmentedToggle<T extends string | number>({
    options,
    value,
    onChange,
    ariaLabel,
}: SegmentedToggleProps<T>) {
    return (
        <div className="segmented-toggle" role="group" aria-label={ariaLabel}>
            {options.map(option => (
                <button
                    key={option.value}
                    className={classNames('textbox', 'segmented-button', {
                        toggled: option.value === value,
                    })}
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                >
                    {option.icon && <FontAwesomeIcon icon={option.icon} />}
                    <span>{option.label}</span>
                </button>
            ))}
        </div>
    );
}
