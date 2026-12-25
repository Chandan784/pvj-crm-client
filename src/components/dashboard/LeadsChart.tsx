"use client";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export function LeadsChart({
  data,
}: {
  data: { day: string; leads: number }[];
}) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 16, right: 4, left: 4, bottom: 0 }}
        >
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#9aa5b5", fontSize: 10 }}
            interval={0}
          />
          <Tooltip
            cursor={{ fill: "#f1f5fa" }}
            contentStyle={{
              border: "1px solid #e6ebf2",
              borderRadius: 10,
              fontSize: 12,
            }}
          />
          <Bar
            dataKey="leads"
            fill="#3b82f6"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
