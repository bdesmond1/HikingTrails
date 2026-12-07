import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { colors } from '../theme';

// Small line chart of daily closing prices. `points` = [{ date, close }] oldest first.
export default function PriceChart({ points }) {
  const [width, setWidth] = useState(0);

  if (!points || points.length < 2) {
    return <Text style={styles.empty}>No chart data</Text>;
  }

  const closes = points.map(p => p.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const isUp = closes[closes.length - 1] >= closes[0];
  const lineColor = isUp ? colors.up : colors.down;

  // Chart from slightly below the lowest price so the line isn't squashed.
  const padding = (max - min) * 0.1 || 1;
  const offset = Math.max(0, min - padding);
  const data = points.map(p => ({ value: p.close - offset }));

  const yAxisWidth = 44;
  const chartWidth = Math.max(0, width - yAxisWidth - 10);

  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <LineChart
          data={data}
          width={chartWidth}
          height={180}
          spacing={chartWidth / (data.length - 1)}
          initialSpacing={0}
          endSpacing={0}
          hideDataPoints
          thickness={2}
          color={lineColor}
          areaChart
          startFillColor={lineColor}
          endFillColor={lineColor}
          startOpacity={0.25}
          endOpacity={0.02}
          maxValue={max + padding - offset}
          noOfSections={4}
          yAxisLabelWidth={yAxisWidth}
          yAxisOffset={0}
          formatYLabel={label => (Number(label) + offset).toFixed(0)}
          yAxisTextStyle={styles.axisText}
          yAxisColor="transparent"
          xAxisColor={colors.boxBorder}
          rulesColor="#EEEEEE"
          disableScroll
        />
      )}
      <View style={styles.dates}>
        <Text style={styles.axisText}>{points[0].date}</Text>
        <Text style={styles.axisText}>{points[points.length - 1].date}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, textAlign: 'center', padding: 20 },
  axisText: { fontSize: 13, color: colors.muted },
  dates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 44,
    marginTop: 8,
  },
});
