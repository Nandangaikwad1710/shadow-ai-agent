import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { AlertTriangle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CATEGORIES = [
  "Text Generation",
  "Image Generation",
  "Video Generation",
  "Code Assistant",
  "Data Analysis",
  "Translation",
  "Voice/Audio",
  "Chatbot",
  "Other"
];

export default function SubmitReport() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    tool_name: "",
    category: "",
    reporter: "",
    department: "",
    description: ""
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await axios.post(`${API}/reports`, formData);
      toast.success("Report submitted successfully");
      navigate("/reports");
    } catch (error) {
      console.error("Failed to submit report:", error);
      toast.error("Failed to submit report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-black tracking-tight mb-2" data-testid="submit-report-title">Report Shadow AI Tool</h1>
        <p className="text-muted-foreground">Help us maintain visibility by reporting unauthorized AI tools in your organization</p>
      </div>

      <div className="glass-card p-8 rounded-sm">
        <div className="flex items-start gap-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-sm mb-6">
          <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-amber-500 mb-1">Why report shadow AI?</p>
            <p className="text-muted-foreground">
              Shadow AI tools can pose security, compliance, and data privacy risks. By reporting them, 
              you help protect your organization and enable proper governance.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="tool_name">AI Tool Name *</Label>
              <Input
                id="tool_name"
                data-testid="report-tool-name-input"
                value={formData.tool_name}
                onChange={(e) => setFormData({...formData, tool_name: e.target.value})}
                placeholder="e.g., ChatGPT, Midjourney"
                className="bg-background/50 border-white/20"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({...formData, category: value})}
                required
              >
                <SelectTrigger data-testid="report-category-select" className="bg-background/50 border-white/20">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-[#15161C] border-white/10">
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="reporter">Your Name *</Label>
              <Input
                id="reporter"
                data-testid="report-reporter-input"
                value={formData.reporter}
                onChange={(e) => setFormData({...formData, reporter: e.target.value})}
                placeholder="John Doe"
                className="bg-background/50 border-white/20"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="department">Department *</Label>
              <Input
                id="department"
                data-testid="report-department-input"
                value={formData.department}
                onChange={(e) => setFormData({...formData, department: e.target.value})}
                placeholder="e.g., Marketing, Engineering"
                className="bg-background/50 border-white/20"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              data-testid="report-description-input"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Provide details about how the tool is being used, by whom, and any concerns..."
              className="bg-background/50 border-white/20 min-h-32"
              required
            />
            <p className="text-xs text-muted-foreground mt-2">
              Include information about usage frequency, number of users, and any security or compliance concerns.
            </p>
          </div>

          <div className="flex gap-4 pt-4">
            <Button
              type="submit"
              data-testid="submit-report-button"
              disabled={submitting}
              className="bg-[#6366F1] hover:bg-[#5558E3] flex-1"
            >
              <Send className="w-4 h-4 mr-2" />
              {submitting ? "Submitting..." : "Submit Report"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/reports")}
              className="border-white/10"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}