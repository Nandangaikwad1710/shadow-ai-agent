import { useEffect, useState } from "react";
import axios from "axios";
import { Activity, AlertTriangle, Package, FileText, ShieldAlert, TrendingUp } from "lucide-react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MetricCard = ({ title, value, icon: Icon, trend, color }) => (
  <div className="glass-card p-6 rounded-sm hover-lift" data-testid={`metric-${title.toLowerCase().replace(/\s+/g, '-')}`}>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">{title}</p>
        <h3 className="text-4xl font-black tracking-tight" style={{ color }}>{value}</h3>
        {trend && (
          <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> {trend}
          </p>
        )}
      </div>
      <div className="p-3 rounded-sm" style={{ backgroundColor: `${color}20` }}>
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, activitiesRes, toolsRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/activities`),
        axios.get(`${API}/tools`)
      ]);
      setStats(statsRes.data);
      setActivities(activitiesRes.data.slice(0, 10));
      setTools(toolsRes.data);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const riskDistribution = tools.reduce((acc, tool) => {
    const level = tool.risk_level || "Not Assessed";
    acc[level] = (acc[level] || 0) + 1;
    return acc;
  }, {});

  const pieData = Object.entries(riskDistribution).map(([name, value]) => ({ name, value }));
  
  const COLORS = {
    "Critical": "#EF4444",
    "High": "#F59E0B",
    "Medium": "#3B82F6",
    "Low": "#10B981",
    "Not Assessed": "#64748B"
  };

  const categoryData = tools.reduce((acc, tool) => {
    acc[tool.category] = (acc[tool.category] || 0) + 1;
    return acc;
  }, {});

  const barData = Object.entries(categoryData).map(([category, count]) => ({ category, count }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-4xl font-black tracking-tight mb-2" data-testid="dashboard-title">Shadow AI Governance</h1>
        <p className="text-muted-foreground">Real-time visibility into AI tool usage across your organization</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <MetricCard
          title="AI Tools Detected"
          value={stats?.total_tools || 0}
          icon={Package}
          color="#6366F1"
          trend="+12% this month"
        />
        <MetricCard
          title="Critical Risks"
          value={stats?.critical_risks || 0}
          icon={ShieldAlert}
          color="#EF4444"
        />
        <MetricCard
          title="Active Policies"
          value={stats?.total_policies || 0}
          icon={FileText}
          color="#10B981"
        />
        <MetricCard
          title="Pending Reports"
          value={stats?.total_reports || 0}
          icon={AlertTriangle}
          color="#F59E0B"
        />
        <MetricCard
          title="High Risks"
          value={stats?.high_risks || 0}
          icon={Activity}
          color="#F59E0B"
        />
        <MetricCard
          title="Compliance Rate"
          value={`${stats?.compliance_rate || 0}%`}
          icon={TrendingUp}
          color="#10B981"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 rounded-sm" data-testid="risk-distribution-chart">
          <h3 className="text-xl font-bold mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[entry.name] || "#64748B"} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6 rounded-sm" data-testid="category-distribution-chart">
          <h3 className="text-xl font-bold mb-4">Tools by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData}>
              <XAxis dataKey="category" stroke="#64748B" />
              <YAxis stroke="#64748B" />
              <Tooltip contentStyle={{ backgroundColor: '#15161C', border: '1px solid rgba(255,255,255,0.1)' }} />
              <Bar dataKey="count" fill="#6366F1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card p-6 rounded-sm" data-testid="recent-activities">
        <h3 className="text-xl font-bold mb-4">Recent Activities</h3>
        <div className="space-y-3">
          {activities.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No recent activities</p>
          ) : (
            activities.map((activity) => (
              <div
                key={activity.id}
                data-testid={`activity-${activity.type}`}
                className="flex items-start gap-4 p-4 rounded-sm bg-white/5 hover:bg-white/10 transition-colors duration-200"
              >
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  activity.severity === 'warning' ? 'bg-[#F59E0B]' :
                  activity.severity === 'error' ? 'bg-[#EF4444]' : 'bg-[#10B981]'
                }`}></div>
                <div className="flex-1">
                  <p className="text-sm">{activity.description}</p>
                  <p className="text-xs text-muted-foreground mt-1 mono">
                    {new Date(activity.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}