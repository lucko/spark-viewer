import { CSSProperties, useRef } from 'react';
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
import getTheme from '../../util/victoryCharts';

const CHART_HEIGHT = 210;

export interface MetricSeries {
    name: string;
    data: { x: number; y: number }[];
    color: string;
}

export interface MetricGraphProps {
    series: MetricSeries[];
    format: (value: number) => string;
}

export default function MetricGraph({ series, format }: MetricGraphProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const width = useContainerWidth(containerRef);

    return (
        <>
            <div className="graph-container" ref={containerRef}>
                {width !== undefined && width > 0 && (
                    <VictoryChart
                        theme={getTheme()}
                        scale={{ x: 'time' }}
                        minDomain={{ y: 0 }}
                        domainPadding={{ y: [0, 20] }}
                        padding={{ top: 20, right: 24, bottom: 25, left: 60 }}
                        height={CHART_HEIGHT}
                        width={width}
                        animate={false}
                        containerComponent={
                            <VictoryVoronoiContainer
                                voronoiDimension="x"
                                mouseFollowTooltips
                                labels={({ datum }) =>
                                    `${datum.childName}: ${format(datum.y)}`
                                }
                                labelComponent={
                                    <CustomTooltip
                                        series={series}
                                        format={format}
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
                                new Date(timestamp).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })
                            }
                            style={{
                                axis: {
                                    strokeWidth: 1,
                                },
                                ticks: {
                                    size: 4,
                                },
                                tickLabels: {
                                    fontSize: 10,
                                },
                                grid: {
                                    stroke: 'rgba(156, 163, 175, 0.15)',
                                    strokeWidth: 1,
                                    strokeDasharray: '0',
                                },
                            }}
                        />

                        <VictoryAxis
                            dependentAxis
                            tickFormat={value => format(value)}
                            style={{
                                axis: {
                                    strokeWidth: 1,
                                },
                                ticks: {
                                    size: 4,
                                },
                                tickLabels: {
                                    fontSize: 10,
                                },
                                grid: {
                                    stroke: 'rgba(156, 163, 175, 0.15)',
                                    strokeWidth: 1,
                                    strokeDasharray: '0',
                                },
                            }}
                        />

                        {series.map(s => (
                            <VictoryLine
                                key={s.name}
                                data={s.data}
                                name={s.name}
                                interpolation="monotoneX"
                                style={{
                                    data: {
                                        stroke: s.color,
                                        strokeWidth: 2,
                                    },
                                    labels: {
                                        fill: s.color,
                                        fontFamily: 'JetBrains Mono',
                                        fontSize: 16,
                                    },
                                }}
                            />
                        ))}
                    </VictoryChart>
                )}
            </div>
            <div className="legend">
                {series.map(s => (
                    <span key={s.name} className="legend-item">
                        <span
                            className="legend-dot"
                            style={{ backgroundColor: s.color }}
                        />
                        {s.name}
                    </span>
                ))}
            </div>
        </>
    );
}

const TOOLTIP_FONT_SIZE = 12;
const TOOLTIP_LINE_HEIGHT = 18;
const TOOLTIP_PAD_X = 12;
const TOOLTIP_PAD_Y = 8;

// props are injected by VictoryVoronoiContainer
const CustomTooltip = ({
    series,
    format,
    ...props
}: VictoryTooltipProps & {
    series: MetricSeries[];
    format: (value: number) => string;
    activePoints?: any[];
    scale?: any;
}) => {
    const { activePoints, scale } = props;
    if (!activePoints?.length) return null;

    const hoverX = activePoints[0]._x as number;
    const x = scale.x(hoverX);
    const [bottom, top] = scale.y.range();

    const lines = [
        formatTime(hoverX),
        ...activePoints.map(point => `${point.childName}: ${format(point._y)}`),
    ];
    const lineStyles: CSSProperties[] = [
        {
            fill: '#ffffff',
            fontFamily: 'JetBrains Mono',
            fontSize: TOOLTIP_FONT_SIZE,
        },
        ...activePoints.map(point => ({
            fill:
                series.find(s => s.name === point.childName)?.color ??
                '#ffffff',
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
                {activePoints.map(point => (
                    <circle
                        key={point.childName}
                        cx={x}
                        cy={scale.y(point._y)}
                        r={3.5}
                        fill={
                            series.find(s => s.name === point.childName)?.color
                        }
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
CustomTooltip.defaultEvents = VictoryTooltip.defaultEvents;

// x and y are the centre of the flyout, injected by VictoryTooltip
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
