import React from "react";
import "./styles.css";

interface StatItem {
  label: string;
  value: string;
  change: string;
  up: boolean;
}

interface ActivityItem {
  action: string;
  time: string;
}

const stats: StatItem[] = [
  { label: "Total Users", value: "12,847", change: "+12.5%", up: true },
  { label: "Revenue", value: "$48,290", change: "+8.2%", up: true },
  { label: "Active Sessions", value: "1,423", change: "-3.1%", up: false },
  { label: "Conversion Rate", value: "3.24%", change: "+0.8%", up: true },
];

const recentActivity: ActivityItem[] = [
  { action: "New user registered", time: "2 min ago" },
  { action: "Order #1234 completed", time: "15 min ago" },
  { action: "Payment received $299", time: "1 hour ago" },
  { action: "Support ticket resolved", time: "2 hours ago" },
  { action: "New product added", time: "3 hours ago" },
];

const App: React.FC = () => {
  return (
    <div className="analytics">
      <h2>Analytics Dashboard</h2>

      <div className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card">
            <span className="stat-label">{stat.label}</span>
            <span className="stat-value">{stat.value}</span>
            <span className={`stat-change ${stat.up ? "up" : "down"}`}>
              {stat.change}
            </span>
          </div>
        ))}
      </div>

      <div className="activity-section">
        <h3>Recent Activity</h3>
        <ul className="activity-list">
          {recentActivity.map((item, i) => (
            <li key={i} className="activity-item">
              <span>{item.action}</span>
              <span className="activity-time">{item.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default App;
