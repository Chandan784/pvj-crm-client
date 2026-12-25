import { ArrowUpRight, TrendingUp, Star, Target, Users } from "lucide-react";
const icons = { users: Users, trend: TrendingUp, star: Star, target: Target };
export function MetricCard({
  label,
  value,
  icon,
  hint,
}: {
  label: string;
  value: string;
  icon: keyof typeof icons;
  hint?: string;
}) {
  const Icon = icons[icon];
  return (
    <div className="metric-card">
      <div className="metric-label">
        <span>
          <Icon size={15} />
          {label}
        </span>
        {hint && <small>{hint}</small>}
      </div>
      <strong>{value}</strong>
    </div>
  );
}
