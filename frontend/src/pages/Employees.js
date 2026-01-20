import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Users, Activity, Clock, TrendingUp } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const StatusBadge = ({ lastSeen }) => {
  const now = new Date();
  const last = new Date(lastSeen);
  const diffMinutes = (now - last) / 1000 / 60;
  
  const isOnline = diffMinutes < 5;
  
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${
        isOnline ? 'bg-green-500' : 'bg-gray-500'
      }`}></div>
      <span className={`text-xs ${
        isOnline ? 'text-green-500' : 'text-gray-500'
      }`}>
        {isOnline ? 'Online' : 'Offline'}
      </span>
    </div>
  );
};

export default function Employees() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [employeeStats, setEmployeeStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEmployees();
    const interval = setInterval(loadEmployees, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const loadEmployees = async () => {
    try {
      const response = await axios.get(`${API}/employees`);
      setEmployees(response.data);
      
      // Load stats for each employee
      const stats = {};
      for (const emp of response.data) {
        try {
          const statsRes = await axios.get(`${API}/employees/${emp.id}/stats`);
          stats[emp.id] = statsRes.data;
        } catch (error) {
          console.error(`Failed to load stats for ${emp.id}:`, error);
        }
      }
      setEmployeeStats(stats);
    } catch (error) {
      console.error("Failed to load employees:", error);
      toast.error("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading employees...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-4xl font-black tracking-tight mb-2" data-testid="employees-page-title">Employee Monitoring</h1>
        <p className="text-muted-foreground">Real-time monitoring of AI tool usage across your organization</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Total Employees</p>
              <h3 className="text-4xl font-black tracking-tight text-[#6366F1]">{employees.length}</h3>
            </div>
            <Users className="w-6 h-6 text-[#6366F1]" />
          </div>
        </div>
        
        <div className="glass-card p-6 rounded-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Online Now</p>
              <h3 className="text-4xl font-black tracking-tight text-green-500">
                {employees.filter(emp => {
                  if (!emp.last_seen) return false;
                  const diff = (new Date() - new Date(emp.last_seen)) / 1000 / 60;
                  return diff < 5;
                }).length}
              </h3>
            </div>
            <Activity className="w-6 h-6 text-green-500" />
          </div>
        </div>
        
        <div className="glass-card p-6 rounded-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Total Activities</p>
              <h3 className="text-4xl font-black tracking-tight text-[#F59E0B]">
                {Object.values(employeeStats).reduce((sum, stat) => sum + (stat.total_activities || 0), 0)}
              </h3>
            </div>
            <TrendingUp className="w-6 h-6 text-[#F59E0B]" />
          </div>
        </div>
        
        <div className="glass-card p-6 rounded-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Total Hours</p>
              <h3 className="text-4xl font-black tracking-tight text-[#10B981]">
                {Object.values(employeeStats).reduce((sum, stat) => sum + (stat.total_time_hours || 0), 0).toFixed(1)}
              </h3>
            </div>
            <Clock className="w-6 h-6 text-[#10B981]" />
          </div>
        </div>
      </div>

      {employees.length === 0 ? (
        <div className="glass-card p-12 rounded-sm text-center">
          <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
          <p className="text-muted-foreground mb-4">No employees registered yet</p>
          <p className="text-sm text-muted-foreground">Install the desktop agent on employee computers to start monitoring</p>
        </div>
      ) : (
        <div className="glass-card p-6 rounded-sm">
          <h3 className="text-xl font-bold mb-4">All Employees</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-muted-foreground">Status</th>
                  <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-muted-foreground">Name</th>
                  <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-muted-foreground">Email</th>
                  <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-muted-foreground">Department</th>
                  <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-muted-foreground">Activities</th>
                  <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-muted-foreground">Time Used</th>
                  <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-muted-foreground">Last Seen</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((employee) => {
                  const stats = employeeStats[employee.id] || {};
                  return (
                    <tr
                      key={employee.id}
                      data-testid={`employee-row-${employee.id}`}
                      onClick={() => navigate(`/employees/${employee.id}`)}
                      className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-4">
                        <StatusBadge lastSeen={employee.last_seen} />
                      </td>
                      <td className="py-4 px-4 font-medium">{employee.name}</td>
                      <td className="py-4 px-4 text-sm text-muted-foreground">{employee.email}</td>
                      <td className="py-4 px-4 text-sm">{employee.department}</td>
                      <td className="py-4 px-4 text-sm mono">{stats.total_activities || 0}</td>
                      <td className="py-4 px-4 text-sm mono">{stats.total_time_hours?.toFixed(1) || '0.0'}h</td>
                      <td className="py-4 px-4 text-sm text-muted-foreground mono">
                        {employee.last_seen ? new Date(employee.last_seen).toLocaleString() : 'Never'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}