import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, User, Mail, Building2, Activity, Clock, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function EmployeeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEmployeeData();
    const interval = setInterval(loadEmployeeData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [id]);

  const loadEmployeeData = async () => {
    try {
      const [statsRes, activitiesRes] = await Promise.all([
        axios.get(`${API}/employees/${id}/stats`),
        axios.get(`${API}/employees/${id}/activities`)
      ]);
      
      setEmployee(statsRes.data.employee);
      setStats(statsRes.data);
      setActivities(activitiesRes.data);
    } catch (error) {
      console.error("Failed to load employee data:", error);
      toast.error("Failed to load employee details");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading employee details...</p>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">Employee not found</p>
          <Button onClick={() => navigate("/employees")} className="mt-4">Back to Employees</Button>
        </div>
      </div>
    );
  }

  const isOnline = employee.last_seen && (new Date() - new Date(employee.last_seen)) / 1000 / 60 < 5;

  return (
    <div className="p-8 space-y-6">
      <Button
        data-testid="back-button"
        onClick={() => navigate("/employees")}
        variant="ghost"
        className="mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Employees
      </Button>

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-4xl font-black tracking-tight" data-testid="employee-detail-name">{employee.name}</h1>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${
                isOnline ? 'bg-green-500' : 'bg-gray-500'
              }`}></div>
              <span className={`text-sm font-medium ${
                isOnline ? 'text-green-500' : 'text-gray-500'
              }`}>
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-6 text-muted-foreground">
            <span className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              {employee.email}
            </span>
            <span className="flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              {employee.department}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-sm" data-testid="stats-card">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#6366F1]" />
            Total Activities
          </h3>
          <p className="text-5xl font-black mono">{stats?.total_activities || 0}</p>
        </div>

        <div className="glass-card p-6 rounded-sm">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#10B981]" />
            Time Spent
          </h3>
          <p className="text-5xl font-black mono">{stats?.total_time_hours?.toFixed(1) || '0.0'}<span className="text-2xl">h</span></p>
        </div>

        <div className="glass-card p-6 rounded-sm">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#F59E0B]" />
            Most Used Tool
          </h3>
          <p className="text-2xl font-bold">{stats?.most_used_tool || 'N/A'}</p>
        </div>
      </div>

      {stats?.tools_used && Object.keys(stats.tools_used).length > 0 && (
        <div className="glass-card p-6 rounded-sm">
          <h3 className="text-xl font-bold mb-4">Tools Usage Breakdown</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Object.entries(stats.tools_used).map(([tool, count]) => (
              <div key={tool} className="bg-white/5 p-4 rounded-sm">
                <p className="text-sm text-muted-foreground mb-1">{tool}</p>
                <p className="text-2xl font-bold mono">{count}</p>
                <p className="text-xs text-muted-foreground">activities</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-card p-6 rounded-sm" data-testid="activity-timeline">
        <h3 className="text-xl font-bold mb-4">Activity Timeline</h3>
        {activities.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No activities recorded yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((activity) => (
              <div
                key={activity.id}
                data-testid={`activity-${activity.id}`}
                className="flex items-start gap-4 p-4 rounded-sm bg-white/5 hover:bg-white/10 transition-colors"
              >
                <div className="w-2 h-2 rounded-full bg-[#6366F1] mt-2"></div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium">{activity.tool_name}</p>
                    <span className="text-xs text-muted-foreground mono">
                      {new Date(activity.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="px-2 py-1 rounded-sm bg-[#6366F1]/20 text-[#6366F1] text-xs">
                      {activity.category}
                    </span>
                    <span className="mono">{Math.floor(activity.duration_seconds / 60)}m {activity.duration_seconds % 60}s</span>
                    {activity.url && (
                      <span className="truncate max-w-xs">{activity.url}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}