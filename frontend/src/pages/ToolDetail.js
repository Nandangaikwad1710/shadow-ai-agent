import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, AlertTriangle, Activity, Users, Calendar, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RiskBadge = ({ level }) => {
  const colors = {
    "Critical": "bg-red-500/20 text-red-500 border-red-500/50",
    "High": "bg-amber-500/20 text-amber-500 border-amber-500/50",
    "Medium": "bg-blue-500/20 text-blue-500 border-blue-500/50",
    "Low": "bg-green-500/20 text-green-500 border-green-500/50",
    "Not Assessed": "bg-gray-500/20 text-gray-500 border-gray-500/50"
  };
  
  return (
    <span className={`px-4 py-2 rounded-sm text-sm font-medium uppercase tracking-wider border ${colors[level] || colors["Not Assessed"]}`}>
      {level}
    </span>
  );
};

export default function ToolDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tool, setTool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assessing, setAssessing] = useState(false);

  useEffect(() => {
    loadTool();
  }, [id]);

  const loadTool = async () => {
    try {
      const response = await axios.get(`${API}/tools/${id}`);
      setTool(response.data);
    } catch (error) {
      console.error("Failed to load tool:", error);
      toast.error("Failed to load tool details");
    } finally {
      setLoading(false);
    }
  };

  const handleAssessRisk = async () => {
    setAssessing(true);
    try {
      const response = await axios.post(`${API}/tools/${id}/assess-risk`, {
        tool_name: tool.name,
        category: tool.category,
        description: tool.description
      });
      
      toast.success("AI risk assessment completed");
      setTool({
        ...tool,
        risk_score: response.data.risk_score,
        risk_level: response.data.risk_level,
        ai_assessment: response.data.assessment
      });
    } catch (error) {
      console.error("Failed to assess risk:", error);
      toast.error("Failed to assess risk. Please try again.");
    } finally {
      setAssessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading tool details...</p>
        </div>
      </div>
    );
  }

  if (!tool) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-muted-foreground">Tool not found</p>
          <Button onClick={() => navigate("/tools")} className="mt-4">Back to Tools</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <Button
        data-testid="back-button"
        onClick={() => navigate("/tools")}
        variant="ghost"
        className="mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Tools
      </Button>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight mb-2" data-testid="tool-detail-name">{tool.name}</h1>
          <p className="text-lg text-muted-foreground">{tool.description}</p>
        </div>
        <RiskBadge level={tool.risk_level} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-sm" data-testid="tool-info-card">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#6366F1]" />
            Tool Information
          </h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Category</p>
              <p className="font-medium">{tool.category}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Status</p>
              <p className="font-medium">{tool.status}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Compliance</p>
              <p className="font-medium">{tool.compliance_status}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-6 rounded-sm" data-testid="usage-stats-card">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#6366F1]" />
            Usage Statistics
          </h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Active Users</p>
              <p className="text-3xl font-black mono">{tool.users_count}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Department</p>
              <p className="font-medium flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                {tool.department}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-6 rounded-sm" data-testid="timeline-card">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#6366F1]" />
            Timeline
          </h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Detected</p>
              <p className="font-medium text-sm mono">{new Date(tool.detected_date).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Last Used</p>
              <p className="font-medium text-sm mono">{new Date(tool.last_used).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card p-6 rounded-sm" data-testid="risk-assessment-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-[#F59E0B]" />
            AI-Powered Risk Assessment
          </h3>
          <Button
            data-testid="assess-risk-button"
            onClick={handleAssessRisk}
            disabled={assessing}
            className="bg-[#6366F1] hover:bg-[#5558E3]"
          >
            {assessing ? "Assessing..." : tool.ai_assessment ? "Re-assess Risk" : "Assess Risk"}
          </Button>
        </div>

        {tool.risk_score > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Risk Score</span>
              <span className="text-2xl font-black mono">{tool.risk_score}/100</span>
            </div>
            <div className="h-3 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${tool.risk_score}%`,
                  backgroundColor: 
                    tool.risk_score >= 80 ? '#EF4444' :
                    tool.risk_score >= 60 ? '#F59E0B' :
                    tool.risk_score >= 40 ? '#3B82F6' : '#10B981'
                }}
              ></div>
            </div>
          </div>
        )}

        {tool.ai_assessment ? (
          <div className="bg-white/5 p-6 rounded-sm border border-white/10">
            <p className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="ai-assessment-text">{tool.ai_assessment}</p>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No AI assessment available yet.</p>
            <p className="text-sm mt-2">Click the "Assess Risk" button to generate an AI-powered security and compliance analysis.</p>
          </div>
        )}
      </div>

      {tool.notes && (
        <div className="glass-card p-6 rounded-sm">
          <h3 className="text-xl font-bold mb-4">Additional Notes</h3>
          <p className="text-sm text-muted-foreground">{tool.notes}</p>
        </div>
      )}
    </div>
  );
}