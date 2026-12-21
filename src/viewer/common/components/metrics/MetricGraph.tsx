import { CSSProperties } from 'react';
import {
    VictoryAxis,
    VictoryChart,
    VictoryLabelProps,
    VictoryLegend,
    VictoryLine,
    VictoryTooltip,
    VictoryTooltipProps,
    VictoryVoronoiContainer,
} from 'victory';
import getTheme from '../../util/victoryCharts';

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
    const flyoutHeight = 40 + 15 * series.length;
    const flyoutWidth = 220;
    const flyoutOffset = { x: flyoutWidth / 2, y: flyoutHeight / 2 };

    return (
        <>
            <div className="graph-container">
                <VictoryChart
                    theme={getTheme()}
                    scale={{ x: 'time' }}
                    minDomain={{ y: 0 }}
                    domainPadding={{ y: [0, 20] }}
                    padding={{ top: 20, right: 20, bottom: 25, left: 55 }}
                    height={300}
                    width={450}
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
                                    flyoutStyle={{
                                        fill: 'black',
                                        opacity: 0.6,
                                    }}
                                    flyoutWidth={flyoutWidth}
                                    flyoutHeight={flyoutHeight}
                                    flyoutPadding={0}
                                    centerOffset={flyoutOffset}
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
            </div>
            <div className="legend">
                <VictoryLegend
                    standalone
                    theme={getTheme()}
                    width={450}
                    height={30}
                    x={55}
                    orientation="horizontal"
                    gutter={20}
                    data={series.map(s => ({
                        name: s.name,
                        symbol: {
                            fill: s.color,
                            type: 'circle',
                        },
                    }))}
                />
            </div>
        </>
    );
}

// props are injected by VictoryVoronoiContainer
const CustomTooltip = ({
    series,
    ...props
}: VictoryTooltipProps & {
    series: MetricSeries[];
    activePoints?: any[];
    scale?: any;
}) => {
    const { activePoints, scale, text } = props;
    if (!activePoints?.length) return null;

    const x = scale.x(activePoints[0]._x);
    const [bottom, top] = scale.y.range();
    const styles = [props.style ?? []].flat();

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
                // the container always supplies an array of label strings
                text={[formatTime(activePoints[0]._x), ...(text as string[])]}
                style={[{ ...styles[0], fill: 'white' }, ...styles]}
                labelComponent={
                    <TooltipLabel flyoutWidth={props.flyoutWidth as number} />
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
                          text,
                          style,
                          flyoutWidth,
                      }: VictoryLabelProps & { flyoutWidth: number }) => {
    const lineHeight = 17;
    const padding = 10;

    const lines = [text].flat() as string[];
    const styles = [style].flat() as CSSProperties[];
    const top = y - ((lines.length - 1) * lineHeight) / 2;

    return (
        <g pointerEvents="none">
            {lines.map((line, i) => (
                <text
                    key={i}
                    x={i ? x - flyoutWidth / 2 + padding : x}
                    y={top + i * lineHeight}
                    style={styles[i]}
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
