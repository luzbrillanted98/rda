import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, {
    Circle,
    G,
    Path,
    Text as SvgText,
    Line,
} from 'react-native-svg';
import { theme } from '@/theme';
import type { WheelOption } from '@/modules/wheel/types';

type WheelCanvasProps = {
    options: WheelOption[];
    size?: number;
};

export const SEGMENT_COLORS = [
    '#5B7CFF',
    '#7C5CFF',
    '#22C55E',
    '#F59E0B',
    '#EF4444',
    '#06B6D4',
    '#EC4899',
    '#8B5CF6',
];

function polarToCartesian(
    cx: number,
    cy: number,
    r: number,
    angleDeg: number
) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad),
    };
}

function slicePath(
    cx: number,
    cy: number,
    r: number,
    startAngle: number,
    endAngle: number
) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const large = endAngle - startAngle > 180 ? 1 : 0;

    return [
        `M ${cx} ${cy}`,
        `L ${start.x} ${start.y}`,
        `A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`,
        'Z',
    ].join(' ');
}

function truncate(label: string, maxChars: number) {
    return label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label;
}

export default function WheelCanvas({
    options,
    size = 300,
}: WheelCanvasProps) {
    const safeOptions = options.filter((item) => item.label.trim().length > 0);

    const r = size / 2;
    const cx = size / 2;
    const cy = size / 2;

    const outerR = r - 2;
    const sliceR = r - 10;
    const innerHubR = 28;

    const slices = useMemo(() => {
        if (safeOptions.length === 0) {
            return [];
        }

        const anglePerSlice = 360 / safeOptions.length;

        return safeOptions.map((option, i) => {
            const startAngle = i * anglePerSlice;
            const endAngle = startAngle + anglePerSlice;
            const midAngle = startAngle + anglePerSlice / 2;

            const maxChars =
                safeOptions.length <= 4
                    ? 14
                    : safeOptions.length <= 6
                        ? 11
                        : safeOptions.length <= 8
                            ? 8
                            : 6;

            const fontSize =
                safeOptions.length <= 4
                    ? 13
                    : safeOptions.length <= 6
                        ? 11
                        : safeOptions.length <= 8
                            ? 10
                            : 9;

            const labelR =
                safeOptions.length <= 4 ? sliceR * 0.64 : sliceR * 0.6;

            const labelPos = polarToCartesian(cx, cy, labelR, midAngle);

            let textRotation = midAngle;
            if (midAngle > 90 && midAngle < 270) {
                textRotation += 180;
            }

            const dividerStart = polarToCartesian(cx, cy, 0, startAngle);
            const dividerEnd = polarToCartesian(cx, cy, sliceR, startAngle);

            return {
                id: option.id,
                path: slicePath(cx, cy, sliceR, startAngle, endAngle),
                fill: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                label: truncate(option.label, maxChars),
                fontSize,
                labelX: labelPos.x,
                labelY: labelPos.y,
                textRotation,
                dividerStart,
                dividerEnd,
            };
        });
    }, [safeOptions, cx, cy, sliceR]);

    return (
        <View style={{ width: size, height: size }}>
            <Svg width={size} height={size}>
                <Circle
                    cx={cx}
                    cy={cy}
                    r={outerR}
                    fill={theme.colors.surface}
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth={3}
                />

                <Circle
                    cx={cx}
                    cy={cy}
                    r={sliceR + 3}
                    fill="transparent"
                    stroke={theme.colors.border}
                    strokeWidth={2}
                />

                {slices.map((slice) => (
                    <G key={slice.id}>
                        <Path
                            d={slice.path}
                            fill={slice.fill}
                            stroke="rgba(11,18,32,0.9)"
                            strokeWidth={1.5}
                        />

                        <Line
                            x1={slice.dividerStart.x}
                            y1={slice.dividerStart.y}
                            x2={slice.dividerEnd.x}
                            y2={slice.dividerEnd.y}
                            stroke="rgba(255,255,255,0.16)"
                            strokeWidth={1}
                        />

                        <SvgText
                            x={slice.labelX}
                            y={slice.labelY}
                            fontSize={slice.fontSize}
                            fontWeight="800"
                            fill="#FFFFFF"
                            textAnchor="middle"
                            alignmentBaseline="middle"
                            rotation={slice.textRotation}
                            originX={slice.labelX}
                            originY={slice.labelY}
                        >
                            {slice.label}
                        </SvgText>
                    </G>
                ))}

                <Circle
                    cx={cx}
                    cy={cy}
                    r={innerHubR + 6}
                    fill="rgba(255,255,255,0.08)"
                />

                <Circle
                    cx={cx}
                    cy={cy}
                    r={innerHubR}
                    fill={theme.colors.background}
                    stroke="#FFFFFF"
                    strokeWidth={3}
                />

                <Circle
                    cx={cx}
                    cy={cy}
                    r={8}
                    fill={theme.colors.primary}
                />
            </Svg>
        </View>
    );
}