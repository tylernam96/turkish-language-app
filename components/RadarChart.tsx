import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polygon, Line, Circle, Text as SvgText } from 'react-native-svg';
import Colors from '@/constants/colors';
import { SkillScores } from '@/types';

interface Props {
  scores: SkillScores;
  size?: number;
}

const LABELS = ['Vocabulary', 'Grammar', 'Comprehension', 'Fluency', 'Retention'];
const KEYS: (keyof SkillScores)[] = ['vocabulary', 'grammar', 'comprehension', 'fluency', 'retention'];
const MAX_SCORE = 10;
const RINGS = [2, 4, 6, 8, 10];

const C = Colors.dark;

function polarToCartesian(cx: number, cy: number, r: number, angleIndex: number, total: number) {
  const angle = (Math.PI * 2 * angleIndex) / total - Math.PI / 2;
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  };
}

export default function RadarChart({ scores, size = 260 }: Props) {
  const center = size / 2;
  const radius = (size / 2) - 40;
  const numAxes = KEYS.length;

  const ringPolygons = useMemo(() => {
    return RINGS.map((ring) => {
      const r = (ring / MAX_SCORE) * radius;
      const points = Array.from({ length: numAxes }, (_, i) => {
        const p = polarToCartesian(center, center, r, i, numAxes);
        return `${p.x},${p.y}`;
      }).join(' ');
      return { ring, points };
    });
  }, [center, radius, numAxes]);

  const axisLines = useMemo(() => {
    return Array.from({ length: numAxes }, (_, i) => {
      const p = polarToCartesian(center, center, radius, i, numAxes);
      return { x1: center, y1: center, x2: p.x, y2: p.y };
    });
  }, [center, radius, numAxes]);

  const dataPoints = useMemo(() => {
    return KEYS.map((key, i) => {
      const val = Math.min(scores[key], MAX_SCORE);
      const r = (val / MAX_SCORE) * radius;
      return polarToCartesian(center, center, r, i, numAxes);
    });
  }, [scores, center, radius, numAxes]);

  const dataPolygon = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const labelPositions = useMemo(() => {
    return LABELS.map((label, i) => {
      const p = polarToCartesian(center, center, radius + 28, i, numAxes);
      return { label, x: p.x, y: p.y, score: scores[KEYS[i]] };
    });
  }, [center, radius, numAxes, scores]);

  const totalPower = useMemo(() => {
    const sum = KEYS.reduce((acc, key) => acc + scores[key], 0);
    return (sum / (MAX_SCORE * KEYS.length) * 100).toFixed(0);
  }, [scores]);

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        {ringPolygons.map(({ ring, points }) => (
          <Polygon
            key={`ring-${ring}`}
            points={points}
            fill="none"
            stroke={C.border}
            strokeWidth={ring === MAX_SCORE ? 1.5 : 0.5}
            opacity={0.6}
          />
        ))}

        {axisLines.map((line, i) => (
          <Line
            key={`axis-${i}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={C.border}
            strokeWidth={0.5}
            opacity={0.4}
          />
        ))}

        <Polygon
          points={dataPolygon}
          fill="rgba(212, 164, 76, 0.15)"
          stroke={C.primary}
          strokeWidth={2}
        />

        {dataPoints.map((p, i) => (
          <Circle
            key={`dot-${i}`}
            cx={p.x}
            cy={p.y}
            r={4}
            fill={C.primary}
            stroke={C.bg}
            strokeWidth={2}
          />
        ))}

        {labelPositions.map(({ label, x, y, score }, i) => (
          <SvgText
            key={`label-${i}`}
            x={x}
            y={y}
            fontSize={10}
            fill={C.textSecondary}
            textAnchor="middle"
            alignmentBaseline="middle"
          >
            {label}
          </SvgText>
        ))}
      </Svg>

      <View style={styles.scoresRow}>
        {KEYS.map((key, i) => (
          <View key={key} style={styles.scoreItem}>
            <Text style={styles.scoreValue}>{scores[key].toFixed(1)}</Text>
            <Text style={styles.scoreLabel}>{LABELS[i]}</Text>
          </View>
        ))}
      </View>

      <View style={styles.powerRow}>
        <Text style={styles.powerLabel}>Overall Power</Text>
        <Text style={styles.powerValue}>{totalPower}</Text>
        <Text style={styles.powerUnit}>/ 100</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center' as const,
  },
  scoresRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
    gap: 12,
    marginTop: 8,
    paddingHorizontal: 8,
  },
  scoreItem: {
    alignItems: 'center' as const,
    minWidth: 56,
  },
  scoreValue: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: C.primary,
  },
  scoreLabel: {
    fontSize: 10,
    color: C.textMuted,
    marginTop: 2,
  },
  powerRow: {
    flexDirection: 'row' as const,
    alignItems: 'baseline' as const,
    marginTop: 16,
    gap: 6,
  },
  powerLabel: {
    fontSize: 13,
    color: C.textSecondary,
    fontWeight: '600' as const,
  },
  powerValue: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: C.primary,
  },
  powerUnit: {
    fontSize: 14,
    color: C.textMuted,
  },
});
