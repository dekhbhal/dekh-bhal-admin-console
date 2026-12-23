"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };
const TOOLTIP = {
  contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 },
  labelStyle: { color: "var(--foreground)" },
};

/** One series per chart, so one hue and no legend; the sr-only table is the text alternative. */
export function BookingCharts({
  byState,
  daily,
}: {
  byState: { state: string; count: number }[];
  daily: { day: string; created: number }[];
}) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <figure className="rounded-xl border bg-card p-4">
        <figcaption className="mb-2 text-sm font-medium">Bookings by state</figcaption>
        <div className="h-56" aria-hidden="true">
          <ResponsiveContainer>
            <BarChart data={byState} layout="vertical" margin={{ left: 16, right: 16 }}>
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="state" tick={AXIS} axisLine={false} tickLine={false} width={96} />
              <Tooltip {...TOOLTIP} cursor={{ fill: "var(--muted)" }} />
              <Bar dataKey="count" name="Bookings" fill="var(--primary)" radius={[0, 4, 4, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="sr-only">
          <caption>Bookings by state</caption>
          <tbody>
            {byState.map((row) => (
              <tr key={row.state}>
                <th scope="row">{row.state}</th>
                <td>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
      <figure className="rounded-xl border bg-card p-4">
        <figcaption className="mb-2 text-sm font-medium">Bookings created per day</figcaption>
        <div className="h-56" aria-hidden="true">
          <ResponsiveContainer>
            <LineChart data={daily} margin={{ left: 0, right: 16, top: 8 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="day" tick={AXIS} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
              <Tooltip {...TOOLTIP} cursor={{ stroke: "var(--border)" }} />
              <Line dataKey="created" name="Created" stroke="var(--primary)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <table className="sr-only">
          <caption>Bookings created per day</caption>
          <tbody>
            {daily.map((row) => (
              <tr key={row.day}>
                <th scope="row">{row.day}</th>
                <td>{row.created}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    </div>
  );
}
