import { useEffect, useState } from "react";
import axios from "axios";
import { FileText, Calendar, User, Building2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const StatusBadge = ({ status }) => {
  const colors = {
    "Pending Review": "bg-amber-500/20 text-amber-500 border-amber-500/50",
    "Under Investigation": "bg-blue-500/20 text-blue-500 border-blue-500/50",
    "Resolved": "bg-green-500/20 text-green-500 border-green-500/50",
    "Rejected": "bg-red-500/20 text-red-500 border-red-500/50"
  };
  
  return (
    <span className={`px-3 py-1 rounded-sm text-xs font-medium uppercase tracking-wider border ${colors[status] || colors["Pending Review"]}`}>
      {status}
    </span>
  );
};

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    if (filterStatus === "all") {
      setFilteredReports(reports);
    } else {
      setFilteredReports(reports.filter(report => report.status === filterStatus));
    }
  }, [filterStatus, reports]);

  const loadReports = async () => {
    try {
      const response = await axios.get(`${API}/reports`);
      setReports(response.data);
      setFilteredReports(response.data);
    } catch (error) {
      console.error("Failed to load reports:", error);
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight mb-2" data-testid="reports-page-title">Shadow AI Reports</h1>
          <p className="text-muted-foreground">Review and manage submitted shadow AI reports</p>
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger data-testid="filter-status-select" className="w-56 bg-white/5 border-white/10">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent className="bg-[#15161C] border-white/10">
            <SelectItem value="all">All Reports</SelectItem>
            <SelectItem value="Pending Review">Pending Review</SelectItem>
            <SelectItem value="Under Investigation">Under Investigation</SelectItem>
            <SelectItem value="Resolved">Resolved</SelectItem>
            <SelectItem value="Rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-4">
        {filteredReports.length === 0 ? (
          <div className="text-center py-12 glass-card p-8 rounded-sm">
            <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground">No reports found</p>
          </div>
        ) : (
          filteredReports.map((report) => (
            <div
              key={report.id}
              data-testid={`report-card-${report.id}`}
              className="glass-card p-6 rounded-sm hover-lift"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold">{report.tool_name}</h3>
                    <span className="px-3 py-1 rounded-sm text-xs font-medium bg-[#6366F1]/20 text-[#6366F1] border border-[#6366F1]/50">
                      {report.category}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{report.description}</p>
                </div>
                <StatusBadge status={report.status} />
              </div>
              
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Reporter</p>
                    <p className="font-medium">{report.reporter}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Department</p>
                    <p className="font-medium">{report.department}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Submitted</p>
                    <p className="font-medium mono text-xs">{new Date(report.submitted_date).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}