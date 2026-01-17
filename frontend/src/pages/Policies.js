import { useEffect, useState } from "react";
import axios from "axios";
import { FileText, Plus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Policies() {
  const [policies, setPolicies] = useState([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [newPolicy, setNewPolicy] = useState({
    title: "",
    description: "",
    rules: [""]
  });

  useEffect(() => {
    loadPolicies();
  }, []);

  const loadPolicies = async () => {
    try {
      const response = await axios.get(`${API}/policies`);
      setPolicies(response.data);
    } catch (error) {
      console.error("Failed to load policies:", error);
      toast.error("Failed to load policies");
    } finally {
      setLoading(false);
    }
  };

  const handleAddRule = () => {
    setNewPolicy({...newPolicy, rules: [...newPolicy.rules, ""]});
  };

  const handleRuleChange = (index, value) => {
    const updatedRules = [...newPolicy.rules];
    updatedRules[index] = value;
    setNewPolicy({...newPolicy, rules: updatedRules});
  };

  const handleRemoveRule = (index) => {
    const updatedRules = newPolicy.rules.filter((_, i) => i !== index);
    setNewPolicy({...newPolicy, rules: updatedRules});
  };

  const handleAddPolicy = async (e) => {
    e.preventDefault();
    const validRules = newPolicy.rules.filter(rule => rule.trim() !== "");
    
    if (validRules.length === 0) {
      toast.error("Please add at least one rule");
      return;
    }
    
    try {
      await axios.post(`${API}/policies`, {
        ...newPolicy,
        rules: validRules
      });
      toast.success("Policy created successfully");
      setShowAddDialog(false);
      setNewPolicy({ title: "", description: "", rules: [""] });
      loadPolicies();
    } catch (error) {
      console.error("Failed to create policy:", error);
      toast.error("Failed to create policy");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading policies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight mb-2" data-testid="policies-page-title">AI Governance Policies</h1>
          <p className="text-muted-foreground">Define and enforce AI usage policies across your organization</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button data-testid="add-policy-button" className="bg-[#6366F1] hover:bg-[#5558E3] h-10 px-6">
              <Plus className="w-4 h-4 mr-2" />
              Create Policy
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#15161C] border-white/10 max-w-2xl" aria-describedby="add-policy-description">
            <DialogHeader>
              <DialogTitle>Create New Policy</DialogTitle>
            </DialogHeader>
            <p id="add-policy-description" className="sr-only">Form to create a new AI governance policy</p>
            <form onSubmit={handleAddPolicy} className="space-y-4">
              <div>
                <Label htmlFor="title">Policy Title</Label>
                <Input
                  id="title"
                  data-testid="policy-title-input"
                  value={newPolicy.title}
                  onChange={(e) => setNewPolicy({...newPolicy, title: e.target.value})}
                  className="bg-background/50 border-white/20"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  data-testid="policy-description-input"
                  value={newPolicy.description}
                  onChange={(e) => setNewPolicy({...newPolicy, description: e.target.value})}
                  className="bg-background/50 border-white/20 min-h-24"
                  required
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Policy Rules</Label>
                  <Button type="button" size="sm" onClick={handleAddRule} variant="outline">
                    <Plus className="w-4 h-4 mr-1" /> Add Rule
                  </Button>
                </div>
                <div className="space-y-2">
                  {newPolicy.rules.map((rule, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        data-testid={`policy-rule-input-${index}`}
                        value={rule}
                        onChange={(e) => handleRuleChange(index, e.target.value)}
                        placeholder={`Rule ${index + 1}`}
                        className="bg-background/50 border-white/20"
                      />
                      {newPolicy.rules.length > 1 && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveRule(index)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <Button type="submit" data-testid="submit-policy-button" className="w-full bg-[#6366F1] hover:bg-[#5558E3]">Create Policy</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {policies.length === 0 ? (
          <div className="col-span-full text-center py-12 glass-card p-8 rounded-sm">
            <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground mb-4">No policies created yet</p>
            <Button onClick={() => setShowAddDialog(true)} className="bg-[#6366F1] hover:bg-[#5558E3]">
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Policy
            </Button>
          </div>
        ) : (
          policies.map((policy) => (
            <div
              key={policy.id}
              data-testid={`policy-card-${policy.id}`}
              className="glass-card p-6 rounded-sm hover-lift"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <FileText className="w-6 h-6 text-[#6366F1] mt-1" />
                  <div>
                    <h3 className="text-xl font-bold mb-1">{policy.title}</h3>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Created {new Date(policy.created_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-sm text-xs font-medium uppercase tracking-wider border ${
                  policy.status === "Active" 
                    ? "bg-green-500/20 text-green-500 border-green-500/50" 
                    : "bg-gray-500/20 text-gray-500 border-gray-500/50"
                }`}>
                  {policy.status}
                </span>
              </div>
              
              <p className="text-sm text-muted-foreground mb-4">{policy.description}</p>
              
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Policy Rules</p>
                <ul className="space-y-2">
                  {policy.rules.map((rule, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <span className="text-[#6366F1] mt-1">•</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {policy.assigned_tools > 0 && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-muted-foreground">
                    Applied to <span className="text-foreground font-medium">{policy.assigned_tools}</span> tools
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}