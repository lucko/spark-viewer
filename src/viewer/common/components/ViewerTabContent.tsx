import { IconProp } from '@fortawesome/fontawesome-svg-core';
import {
    faChevronDown,
    faChevronRight,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode, useState } from 'react';
import styles from '../../../style/metadata.module.scss';
import { SparkMetadata } from '../../proto/guards';
import { sectionElementId, ViewerSections } from '../hooks/useViewerSections';
import MetadataDetail from './metadata/MetadataDetail';
import Metrics from './metrics/Metrics';
import MetricsViewToggle, {
    MetricsViewMode,
} from './metrics/MetricsViewToggle';
import TimeRangeSelect from './metrics/TimeRangeSelect';
import { ViewerTab } from './ViewerTabs';
import WidgetStrip from './WidgetStrip';

export interface ViewerTabContentProps {
    tabs: ViewerTab[];
    sections: ViewerSections;
    metadata: SparkMetadata;
}

/**
 * Renders the shared "Stats", "Metadata" and "Metrics" sections, each of
 * which can be collapsed. The "main" section is rendered by each viewer itself.
 */
export default function ViewerTabContent({
    tabs,
    sections,
    metadata,
}: ViewerTabContentProps) {
    const tab = (id: string) => tabs.find(t => t.id === id);
    const statsTab = tab('stats');
    const metadataTab = tab('metadata');
    const metricsTab = tab('metrics');
    const [timeRange, setTimeRange] = useState<number>(15);
    const [metricsViewMode, setMetricsViewMode] =
        useState<MetricsViewMode>('split');

    return (
        <>
            {statsTab && (
                <ViewerTabSection tab={statsTab} sections={sections}>
                    <WidgetStrip metadata={metadata} />
                </ViewerTabSection>
            )}
            {!!metadata.platform && metadataTab && (
                <ViewerTabSection tab={metadataTab} sections={sections}>
                    <div className={styles.metadata}>
                        <MetadataDetail metadata={metadata} />
                    </div>
                </ViewerTabSection>
            )}
            {!!metadata.metrics && metricsTab && (
                <ViewerTabSection
                    tab={metricsTab}
                    sections={sections}
                    actions={
                        <>
                            <MetricsViewToggle
                                value={metricsViewMode}
                                onChange={setMetricsViewMode}
                            />
                            <TimeRangeSelect
                                value={timeRange}
                                onChange={setTimeRange}
                            />
                        </>
                    }
                >
                    <Metrics
                        metrics={metadata.metrics}
                        timeRange={timeRange}
                        mode={metricsViewMode}
                    />
                </ViewerTabSection>
            )}
        </>
    );
}

export interface ViewerTabSectionProps {
    tab: ViewerTab;
    sections: ViewerSections;
    actions?: ReactNode;
    children: ReactNode;
}

/**
 * A collapsible section for one of the viewer tabs.
 */
export function ViewerTabSection({
    tab,
    sections,
    actions,
    children,
}: ViewerTabSectionProps) {
    return (
        <ViewerSection
            id={tab.id}
            label={tab.label}
            icon={tab.icon}
            open={sections.isOpen(tab.id)}
            onToggle={() => sections.toggle(tab.id)}
            actions={actions}
        >
            {children}
        </ViewerSection>
    );
}

export interface ViewerSectionProps {
    id: string;
    label: string;
    icon: IconProp;
    open: boolean;
    onToggle: () => void;
    /** extra controls shown at the end of the header bar while open */
    actions?: ReactNode;
    children: ReactNode;
}

/**
 * A collapsible section. The content is mounted the first time it is opened
 * and then kept mounted (hidden when collapsed), so state such as the
 * selected metadata sub-tab and time range survives collapsing.
 */
export function ViewerSection({
    id,
    label,
    icon,
    open,
    onToggle,
    actions,
    children,
}: ViewerSectionProps) {
    const [opened, setOpened] = useState(open);
    if (open && !opened) {
        setOpened(true);
    }

    return (
        <div id={sectionElementId(id)} className="viewer-section">
            <div className="viewer-section-bar">
                <button
                    className="viewer-section-header"
                    aria-expanded={open}
                    onClick={onToggle}
                >
                    <FontAwesomeIcon
                        icon={open ? faChevronDown : faChevronRight}
                        fixedWidth
                    />
                    <FontAwesomeIcon icon={icon} />
                    <span>{label}</span>
                </button>
                {open && actions}
            </div>
            {opened && (
                <div style={{ display: open ? undefined : 'none' }}>
                    {children}
                </div>
            )}
        </div>
    );
}
