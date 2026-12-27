import classNames from 'classnames';
import { CSSProperties, useMemo, useRef, useState } from 'react';
import {
    VictoryAxis,
    VictoryChart,
    VictoryLabelProps,
    VictoryLine,
    VictoryTooltip,
    VictoryTooltipProps,
    VictoryVoronoiContainer,
} from 'victory';
import useContainerWidth from '../../hooks/useContainerWidth';
import { formatBytesShort } from '../../util/format';
import getTheme from '../../util/victoryCharts';
import { convertSeries, MetricProps, SeriesData } from './Metric';

const CHART_HEIGHT = 320;
const MAX_ACTIVE_SERIES = 2;

interface CombinedSeriesDef {
    id: string;
    name: string;
    color: string;
    data: SeriesData;
    format: (value: number) => string;
    max: number;
    defaultEnabled?: boolean;
}

const doubleFormat = (value: number) => value.toFixed(2);
const intFormat = (value: number) => value.toFixed(0);
const percentFormat = (value: number) => `${(value * 100).toFixed(1)}%`;
const memoryFormat = (value: number) => formatBytesShort(value, 0);
const bytesPerSecFormat = (value: number) => `${formatBytesShort(value, 0)}/s`;

function computeMax(id: string, data: SeriesData): number {
    if (id === 'cpuProcess' || id === 'cpuSystem') {
        return 1;
    }

    const rawMax = Math.max(0, ...data.map(d => d.y));
    if (rawMax === 0) {
        return 1;
    }

    if (id === 'tps') {
        return Math.max(Math.ceil(rawMax / 5) * 5, 20);
    }

    if (id.startsWith('mspt')) {
        return Math.ceil(rawMax / 10) * 10;
    }

    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    return Math.ceil(rawMax / magnitude) * magnitude;
}

function buildAvailableSeries({
    metrics,
    timeRange,
}: MetricProps): CombinedSeriesDef[] {
    const result: CombinedSeriesDef[] = [];

    const push = (
        id: string,
        name: string,
        color: string,
        data: SeriesData | undefined,
        format: (value: number) => string,
        defaultEnabled = false
    ) => {
        if (!data || data.length === 0) return;
        result.push({
            id,
            name,
            color,
            data,
            format,
            max: computeMax(id, data),
            defaultEnabled,
        });
    };

    push(
        'tps',
        'TPS',
        '#71E27D',
        convertSeries(metrics.tps, v => v, timeRange),
        doubleFormat,
        true
    );
    push(
        'mspt95',
        'MSPT',
        '#E271D5',
        convertSeries(metrics.tickDuration, v => v.percentile95, timeRange),
        doubleFormat,
        true
    );
    push(
        'cpuProcess',
        'CPU (process)',
        '#719DE2',
        convertSeries(metrics.cpuUsageProcess, v => v, timeRange),
        percentFormat
    );
    push(
        'cpuSystem',
        'CPU (system)',
        '#F7AD48',
        convertSeries(metrics.cpuUsageSystem, v => v, timeRange),
        percentFormat
    );
    push(
        'memUsed',
        'Memory (heap)',
        '#ff8a5b',
        convertSeries(metrics.memoryUsageHeap, v => v.used, timeRange),
        memoryFormat
    );
    push(
        'memAlloc',
        'Memory (alloc)',
        '#c084fc',
        convertSeries(metrics.memoryAllocation, v => v, timeRange),
        bytesPerSecFormat
    );
    push(
        'players',
        'Players',
        '#b72c7d',
        convertSeries(metrics.worldInfo, v => v.players, timeRange),
        intFormat
    );
    push(
        'entities',
        'Entities',
        '#fc704f',
        convertSeries(metrics.worldInfo, v => v.entities, timeRange),
        intFormat
    );
    push(
        'tileEntities',
        'Tile Entities',
        '#addcff',
        convertSeries(metrics.worldInfo, v => v.tileEntities, timeRange),
        intFormat
    );
    push(
        'chunks',
        'Chunks',
        '#a1a1a1',
        convertSeries(metrics.worldInfo, v => v.chunks, timeRange),
        intFormat
    );
    push(
        'pingMean',
        'Player Ping',
        '#ffdc50',
        convertSeries(metrics.playerPing, v => v.mean, timeRange),
        intFormat
    );

    return result;
}

export default function CombinedMetric({ metrics, timeRange }: MetricProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const width = useContainerWidth(containerRef);
    const theme = useMemo(() => getTheme(), []);

    const availableSeries = useMemo(
        () => buildAvailableSeries({ metrics, timeRange }),
        [metrics, timeRange]
    );

    // Keep enabled ids in toggle order so the last two toggled metrics
    // drive the left/right Y axes, matching RefineGraph's convention.
    const [enabledIds, setEnabledIds] = useState<string[]>(() => {
        const defaults = availableSeries
            .filter(s => s.defaultEnabled)
            .map(s => s.id);
        return defaults.length > 0
            ? defaults
            : availableSeries.slice(0, 2).map(s => s.id);
    });

    const activeSeries = useMemo(() => {
        const byId = new Map(availableSeries.map(s => [s.id, s]));
        return enabledIds
            .map(id => byId.get(id))
            .filter((s): s is CombinedSeriesDef => !!s);
    }, [availableSeries, enabledIds]);

    const axisSeries = activeSeries.slice(-MAX_ACTIVE_SERIES);
    const leftAxisSeries = axisSeries[0];
    const rightAxisSeries = axisSeries.length >= 2 ? axisSeries[1] : undefined;

    const toggleSeries = (id: string) => {
        setEnabledIds(prev => {
            if (prev.includes(id)) {
                return prev.filter(item => item !== id);
            }
            if (prev.length >= MAX_ACTIVE_SERIES) {
                return [...prev.slice(-(MAX_ACTIVE_SERIES - 1)), id];
            }
            return [...prev, id];
        });
    };

    return (
        <div className="metric-combined-wrapper">
            <div className="metric metric-combined">
                <div className="combined-axis-header">
                    <span
                        className="combined-axis-label left"
                        style={
                            leftAxisSeries
                                ? { color: leftAxisSeries.color }
                                : undefined
                        }
                    >
                        {leftAxisSeries ? leftAxisSeries.name : ''}
                    </span>
                    <span className="combined-axis-hint">
                        Compare up to {MAX_ACTIVE_SERIES} metrics
                    </span>
                    <span
                        className="combined-axis-label right"
                        style={
                            rightAxisSeries
                                ? { color: rightAxisSeries.color }
                                : undefined
                        }
                    >
                        {rightAxisSeries ? rightAxisSeries.name : ''}
                    </span>
                </div>
                <div
                    className="graph-container graph-container-combined"
                    ref={containerRef}
                >
                    {activeSeries.length === 0 ? (
                        <div className="combined-empty">
                            Select one or two metrics below to display them on
                            the chart.
                        </div>
                    ) : (
                        width !== undefined &&
                        width > 0 && (
                            <VictoryChart
                                theme={theme}
                                scale={{ x: 'time' }}
                                domain={{ y: [0, 1] }}
                                domainPadding={{ y: [0, 16] }}
                                padding={{
                                    top: 12,
                                    right: rightAxisSeries ? 68 : 24,
                                    bottom: 28,
                                    left: 68,
                                }}
                                height={CHART_HEIGHT}
                                width={width}
                                animate={false}
                                containerComponent={
                                    <VictoryVoronoiContainer
                                        voronoiDimension="x"
                                        mouseFollowTooltips
                                        labels={({ datum }) =>
                                            `${datum.childName}`
                                        }
                                        labelComponent={
                                            <CombinedTooltip
                                                series={activeSeries}
                                                flyoutStyle={{
                                                    fill: 'black',
                                                    opacity: 0.78,
                                                }}
                                                flyoutPadding={0}
                                                cornerRadius={3}
                                                pointerLength={0}
                                            />
                                        }
                                    />
                                }
                            >
                                <VictoryAxis
                                    tickFormat={timestamp =>
                                        new Date(timestamp).toLocaleTimeString(
                                            [],
                                            {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            }
                                        )
                                    }
                                    style={{
                                        axis: { strokeWidth: 1 },
                                        ticks: { size: 4 },
                                        tickLabels: { fontSize: 10 },
                                        grid: {
                                            stroke: 'rgba(156, 163, 175, 0.15)',
                                            strokeWidth: 1,
                                            strokeDasharray: '0',
                                        },
                                    }}
                                />

                                {axisSeries.map((s, i) => (
                                    <VictoryAxis
                                        key={s.id}
                                        dependentAxis
                                        orientation={i === 0 ? 'left' : 'right'}
                                        tickCount={5}
                                        tickFormat={(v: number) =>
                                            s.format(v * s.max)
                                        }
                                        style={{
                                            axis: {
                                                stroke: s.color,
                                                strokeWidth: 1,
                                            },
                                            ticks: {
                                                stroke: s.color,
                                                size: 4,
                                            },
                                            tickLabels: {
                                                fill: s.color,
                                                fontSize: 10,
                                            },
                                            grid:
                                                i === 0
                                                    ? {
                                                          stroke: 'rgba(156, 163, 175, 0.15)',
                                                          strokeWidth: 1,
                                                          strokeDasharray: '0',
                                                      }
                                                    : { stroke: 'none' },
                                        }}
                                    />
                                ))}

                                {activeSeries.map(s => (
                                    <VictoryLine
                                        key={s.id}
                                        name={s.id}
                                        data={s.data.map(point => ({
                                            x: point.x,
                                            y: point.y / s.max,
                                            rawY: point.y,
                                        }))}
                                        interpolation="monotoneX"
                                        style={{
                                            data: {
                                                stroke: s.color,
                                                strokeWidth: 2,
                                            },
                                            labels: {
                                                fill: s.color,
                                                fontFamily: 'JetBrains Mono',
                                                fontSize: 12,
                                            },
                                        }}
                                    />
                                ))}
                            </VictoryChart>
                        )
                    )}
                </div>
            </div>

            <div className="combined-legend">
                {availableSeries.map(s => {
                    const active = enabledIds.includes(s.id);
                    return (
                        <div
                            key={s.id}
                            role="button"
                            tabIndex={0}
                            className={classNames('textbox', 'button', {
                                toggled: active,
                            })}
                            aria-pressed={active}
                            style={{ color: s.color }}
                            onClick={() => toggleSeries(s.id)}
                            onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    toggleSeries(s.id);
                                }
                            }}
                        >
                            {s.name}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function findNearestPoint(
    data: SeriesData,
    targetX: number
): { x: number; y: number } | undefined {
    if (data.length === 0) return undefined;
    let lo = 0;
    let hi = data.length - 1;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (data[mid].x < targetX) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    if (lo > 0) {
        const prev = data[lo - 1];
        const curr = data[lo];
        if (Math.abs(prev.x - targetX) <= Math.abs(curr.x - targetX)) {
            return prev;
        }
    }
    return data[lo];
}

const TOOLTIP_FONT_SIZE = 12;
const TOOLTIP_LINE_HEIGHT = 18;
const TOOLTIP_PAD_X = 12;
const TOOLTIP_PAD_Y = 8;

const CombinedTooltip = ({
    series,
    ...props
}: VictoryTooltipProps & {
    series: CombinedSeriesDef[];
    activePoints?: any[];
    scale?: any;
}) => {
    const { activePoints, scale } = props;
    if (!activePoints?.length) return null;

    const hoverX = activePoints[0]._x as number;
    const x = scale.x(hoverX);
    const [bottom, top] = scale.y.range();

    const items = series
        .map(s => {
            const point = findNearestPoint(s.data, hoverX);
            if (!point) return null;
            return {
                series: s,
                point,
                normY: point.y / s.max,
                label: `${s.name}: ${s.format(point.y)}`,
            };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

    if (items.length === 0) return null;

    const lines = [formatTime(hoverX), ...items.map(it => it.label)];
    const lineStyles: CSSProperties[] = [
        {
            fill: '#ffffff',
            fontFamily: 'JetBrains Mono',
            fontSize: TOOLTIP_FONT_SIZE,
        },
        ...items.map(it => ({
            fill: it.series.color,
            fontFamily: 'JetBrains Mono',
            fontSize: TOOLTIP_FONT_SIZE,
        })),
    ];

    const maxChars = Math.max(...lines.map(l => l.length));
    const flyoutWidth = Math.max(
        140,
        Math.ceil(maxChars * 7.6 + TOOLTIP_PAD_X * 2)
    );
    const flyoutHeight = lines.length * TOOLTIP_LINE_HEIGHT + TOOLTIP_PAD_Y * 2;

    return (
        <g>
            <g pointerEvents="none">
                <line
                    x1={x}
                    x2={x}
                    y1={top}
                    y2={bottom}
                    stroke="#888"
                    strokeWidth={1}
                />
                {items.map(it => (
                    <circle
                        key={it.series.id}
                        cx={scale.x(it.point.x)}
                        cy={scale.y(it.normY)}
                        r={3.5}
                        fill={it.series.color}
                    />
                ))}
            </g>
            <VictoryTooltip
                {...props}
                text={lines}
                style={lineStyles}
                flyoutWidth={flyoutWidth}
                flyoutHeight={flyoutHeight}
                centerOffset={{ x: flyoutWidth / 2, y: flyoutHeight / 2 }}
                dx={0}
                dy={0}
                labelComponent={
                    <TooltipLabel
                        flyoutWidth={flyoutWidth}
                        lines={lines}
                        lineStyles={lineStyles}
                    />
                }
            />
        </g>
    );
};
CombinedTooltip.defaultEvents = VictoryTooltip.defaultEvents;

const TooltipLabel = ({
    x = 0,
    y = 0,
    flyoutWidth,
    lines,
    lineStyles,
}: VictoryLabelProps & {
    flyoutWidth: number;
    lines: string[];
    lineStyles: CSSProperties[];
}) => {
    const top = y - ((lines.length - 1) * TOOLTIP_LINE_HEIGHT) / 2;

    return (
        <g pointerEvents="none">
            {lines.map((line, i) => (
                <text
                    key={i}
                    x={i ? x - flyoutWidth / 2 + TOOLTIP_PAD_X : x}
                    y={top + i * TOOLTIP_LINE_HEIGHT}
                    style={lineStyles[i]}
                    textAnchor={i ? 'start' : 'middle'}
                    dominantBaseline="central"
                >
                    {line}
                </text>
            ))}
        </g>
    );
};

function formatTime(timestamp: number) {
    return new Date(timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}
