import React, { useState } from 'react';
import { useTranslation } from '../hooks/useTranslation';

interface ChartDataset {
  label: string;
  values: number[];
  color: string;
}

interface LineChartProps {
  data: ChartDataset[];
  labels: string[];
  yAxis?: { min: number; max: number; inverted?: boolean };
  focusedLabel?: string | null;
  onLabelClick?: (label: string) => void;
  valueFormatter?: (v: number) => string;
}

const LineChart: React.FC<LineChartProps> = ({ data, labels, yAxis, focusedLabel, onLabelClick, valueFormatter }) => {
  const { t } = useTranslation();
  const [hoveredPoint, setHoveredPoint] = useState<{ datasetLabel: string; index: number } | null>(null);

  if (!data || data.length === 0 || !labels || labels.length < 2) {
    return null;
  }

  const width = 800;
  const height = 400;
  const padding = { top: 30, right: 20, bottom: 60, left: 50 };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const maxValue = Math.max(...data.flatMap(d => d.values), 0);

  const yAxisMin = yAxis?.min ?? 0;
  const yAxisMax = yAxis?.max ?? Math.ceil((maxValue + 1) / 5) * 5;
  const yAxisInverted = yAxis?.inverted ?? false;
  const yRange = yAxisMax === yAxisMin ? 1 : yAxisMax - yAxisMin;

  const yScale = (value: number) => {
    if (yAxisInverted) {
      return padding.top + (((value - yAxisMin) / yRange) * chartHeight);
    }
    return padding.top + chartHeight - (((value - yAxisMin) / yRange) * chartHeight);
  };

  const numTicks = Math.min(yRange + 1, 7);
  const yAxisLabels = Array.from({ length: numTicks }, (_, i) => {
    return Math.round(yAxisMin + (i * (yRange / (numTicks - 1))));
  });

  const xScale = (index: number) => padding.left + (index / (labels.length - 1)) * chartWidth;

  const fmt = valueFormatter ?? ((v: number) => String(v));

  const getOpacity = (label: string) => {
    if (!focusedLabel) return 1;
    return focusedLabel === label ? 1 : 0.12;
  };

  const getStrokeWidth = (label: string) => {
    if (!focusedLabel) return 2.5;
    return focusedLabel === label ? 4 : 1.5;
  };

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <div className="flex-grow relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" aria-labelledby="chart-title">
          <title id="chart-title">Team progression chart</title>

          {/* Y-Axis Grid Lines & Labels */}
          {yAxisLabels.map(label => (
            <g key={`y-axis-${label}`} className="text-gray-400">
              <line
                x1={padding.left} y1={yScale(label)}
                x2={width - padding.right} y2={yScale(label)}
                stroke="currentColor" strokeWidth="0.5" strokeDasharray="2,5" />
              <text
                x={padding.left - 8} y={yScale(label)}
                textAnchor="end" alignmentBaseline="middle" fontSize="11" fill="currentColor">
                {fmt(label)}
              </text>
            </g>
          ))}

          {/* X-Axis Labels */}
          {labels.map((label, index) => (
            <text
              key={`x-axis-${label}`}
              x={xScale(index)} y={height - padding.bottom + 20}
              textAnchor="middle" fontSize="11" fill="currentColor" className="text-gray-300">
              {label}
            </text>
          ))}

          {/* Data Lines */}
          {data.map(dataset => (
            <polyline
              key={dataset.label}
              fill="none"
              stroke={dataset.color}
              strokeWidth={getStrokeWidth(dataset.label)}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={getOpacity(dataset.label)}
              style={{ transition: 'opacity 0.2s, stroke-width 0.2s' }}
              points={dataset.values.map((val, i) => `${xScale(i)},${yScale(val)}`).join(' ')}
            />
          ))}

          {/* Data Points (interactive) */}
          {data.map(dataset =>
            dataset.values.map((val, i) => {
              const isHovered = hoveredPoint?.datasetLabel === dataset.label && hoveredPoint?.index === i;
              return (
                <g key={`${dataset.label}-point-${i}`}>
                  {/* Invisible larger hit area */}
                  <circle
                    cx={xScale(i)} cy={yScale(val)} r="12"
                    fill="transparent"
                    onMouseEnter={() => setHoveredPoint({ datasetLabel: dataset.label, index: i })}
                    onMouseLeave={() => setHoveredPoint(null)}
                    style={{ cursor: 'pointer' }}
                  />
                  {/* Visible dot */}
                  <circle
                    cx={xScale(i)} cy={yScale(val)}
                    r={isHovered ? 6 : 4}
                    fill={dataset.color}
                    opacity={getOpacity(dataset.label)}
                    style={{ transition: 'r 0.1s, opacity 0.2s', pointerEvents: 'none' }}
                  />
                  {/* Tooltip on hover */}
                  {isHovered && (
                    <g>
                      <rect
                        x={xScale(i) - 28} y={yScale(val) - 28}
                        width="56" height="20" rx="4"
                        fill="rgba(0,0,0,0.7)"
                      />
                      <text
                        x={xScale(i)} y={yScale(val) - 14}
                        textAnchor="middle" fontSize="11" fill="white" fontWeight="bold">
                        {fmt(val)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* Legend — clickable for focus */}
      <div className="flex-shrink-0 md:w-48">
        <ul className="space-y-1">
          {data.map(dataset => (
            <li
              key={`legend-${dataset.label}`}
              className="flex items-center gap-2 cursor-pointer rounded px-1 py-0.5 transition-opacity hover:bg-white/10"
              style={{ opacity: focusedLabel && focusedLabel !== dataset.label ? 0.4 : 1, transition: 'opacity 0.2s' }}
              onClick={() => onLabelClick?.(dataset.label)}
              title={t('clickToFocus') || 'Click to focus'}
            >
              <div className="w-4 h-3 rounded flex-shrink-0" style={{ backgroundColor: dataset.color }}></div>
              <span className="text-xs text-gray-200 truncate">{dataset.label}</span>
            </li>
          ))}
        </ul>
        {focusedLabel && (
          <button
            onClick={() => onLabelClick?.(focusedLabel)}
            className="mt-2 w-full text-xs text-gray-400 hover:text-white underline"
          >
            {t('clearFocus') || 'Clear focus'}
          </button>
        )}
      </div>
    </div>
  );
};

export default LineChart;