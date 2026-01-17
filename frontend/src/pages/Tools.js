import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
    <span className={`px-3 py-1 rounded-sm text-xs font-medium uppercase tracking-wider border ${colors[level] || colors["Not Assessed"]}`}>
      {level}
    </span>
  );
};

export default function Tools() {
  const navigate = useNavigate();
  const [tools, setTools] = useState([]);
  const [filteredTools, setFilteredTools] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRisk, setFilterRisk] = useState("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [newTool, setNewTool] = useState({
    name: "",
    category: "",
    description: "",
    department: "",
    users_count: 0
  });

  useEffect(() => {
    loadTools();
  }, []);

  useEffect(() => {
    let filtered = tools;
    
    if (searchTerm) {
      filtered = filtered.filter(tool =>
        tool.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tool.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (filterRisk !== "all") {
      filtered = filtered.filter(tool => tool.risk_level === filterRisk);
    }
    
    setFilteredTools(filtered);
  }, [searchTerm, filterRisk, tools]);

  const loadTools = async () => {
    try {
      const response = await axios.get(`${API}/tools`);
      setTools(response.data);
      setFilteredTools(response.data);
    } catch (error) {
      console.error("Failed to load tools:", error);
      toast.error("Failed to load AI tools");
    } finally {
      setLoading(false);
    }
  };

  const handleAddTool = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/tools`, newTool);
      toast.success("AI tool added successfully");
      setShowAddDialog(false);
      setNewTool({ name: "", category: "", description: "", department: "", users_count: 0 });
      loadTools();
    } catch (error) {
      console.error("Failed to add tool:", error);
      toast.error("Failed to add AI tool");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading AI tools...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight mb-2" data-testid="tools-page-title">AI Tools Inventory</h1>
          <p className="text-muted-foreground">Manage and monitor AI tools across your organization</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button data-testid="add-tool-button" className="bg-[#6366F1] hover:bg-[#5558E3] h-10 px-6">
              <Plus className="w-4 h-4 mr-2" />
              Add Tool
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#15161C] border-white/10" aria-describedby="add-tool-description">
            <DialogHeader>
              <DialogTitle>Add New AI Tool</DialogTitle>
            </DialogHeader>
            <p id="add-tool-description" className="sr-only">Form to add a new AI tool to the inventory</p>
            <form onSubmit={handleAddTool} className="space-y-4">
              <div>
                <Label htmlFor="name">Tool Name</Label>
                <Input
                  id="name"
                  data-testid="tool-name-input"
                  value={newTool.name}
                  onChange={(e) => setNewTool({...newTool, name: e.target.value})}
                  className="bg-background/50 border-white/20"
                  required
                />
              </div>
              <div>
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  data-testid="tool-category-input"
                  value={newTool.category}
                  onChange={(e) => setNewTool({...newTool, category: e.target.value})}
                  className="bg-background/50 border-white/20"
                  placeholder="e.g., Text Generation, Image Gen, Code Assistant"
                  required
                />
              </div>
              <div>
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  data-testid="tool-department-input"
                  value={newTool.department}
                  onChange={(e) => setNewTool({...newTool, department: e.target.value})}
                  className="bg-background/50 border-white/20"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  data-testid="tool-description-input"
                  value={newTool.description}
                  onChange={(e) => setNewTool({...newTool, description: e.target.value})}
                  className="bg-background/50 border-white/20"
                  required
                />
              </div>
              <div>
                <Label htmlFor="users">Number of Users</Label>
                <Input
                  id="users"
                  type="number"
                  data-testid="tool-users-input"
                  value={newTool.users_count}
                  onChange={(e) => setNewTool({...newTool, users_count: parseInt(e.target.value) || 0})}
                  className="bg-background/50 border-white/20"
                />
              </div>
              <Button type="submit" data-testid="submit-tool-button" className="w-full bg-[#6366F1] hover:bg-[#5558E3]">Add Tool</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="search-tools-input"
            placeholder="Search tools by name or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white/5 border-white/10"
          />
        </div>
        <Select value={filterRisk} onValueChange={setFilterRisk}>
          <SelectTrigger data-testid="filter-risk-select" className="w-48 bg-white/5 border-white/10">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Filter by risk" />
          </SelectTrigger>
          <SelectContent className="bg-[#15161C] border-white/10">
            <SelectItem value="all">All Risks</SelectItem>
            <SelectItem value="Critical">Critical</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
            <SelectItem value="Not Assessed">Not Assessed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredTools.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <p className="text-muted-foreground">No tools found matching your criteria</p>
          </div>
        ) : (
          filteredTools.map((tool) => (
            <div
              key={tool.id}
              data-testid={`tool-card-${tool.id}`}
              onClick={() => navigate(`/tools/${tool.id}`)}
              className="glass-card p-6 rounded-sm hover-lift cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-xl font-bold">{tool.name}</h3>
                <RiskBadge level={tool.risk_level} />
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category:</span>
                  <span className="font-medium">{tool.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Department:</span>
                  <span className="font-medium">{tool.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Users:</span>
                  <span className="font-medium mono">{tool.users_count}</span>
                </div>
                {tool.risk_score > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Risk Score:</span>
                    <span className="font-medium mono">{tool.risk_score}/100</span>
                  </div>
                )}
              </div>
              
              <p className="text-sm text-muted-foreground mt-4 line-clamp-2">{tool.description}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}