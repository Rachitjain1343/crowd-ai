import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function Trend({ data }) {
  return (
    <ResponsiveContainer width="100%" height={170}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#2dd4bf" stopOpacity=".45" />
            <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#24354e" />
        <XAxis dataKey="time" minTickGap={45} fontSize={11} />
        <YAxis width={32} allowDecimals={false} fontSize={11} />
        <Tooltip
          contentStyle={{ background: "#101c30", borderColor: "#334155" }}
        />
        <Area
          isAnimationActive={false}
          dataKey="total"
          stroke="#2dd4bf"
          strokeWidth={2}
          fill="url(#fade)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
