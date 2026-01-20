import { Outlet, Link, useLocation } from "react-router-dom";
import { Shield, LayoutDashboard, Package, FileText, AlertTriangle, PlusCircle, Users } from "lucide-react";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/employees", label: "Employees", icon: Package },
  { path: "/tools", label: "AI Tools", icon: Package },
  { path: "/policies", label: "Policies", icon: FileText },
  { path: "/reports", label: "Reports", icon: AlertTriangle },
  { path: "/submit-report", label: "Submit Report", icon: PlusCircle },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen noise-bg">
      <aside className="w-64 border-r border-white/10 bg-[#15161C]/90 backdrop-blur-xl sticky top-0 h-screen">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <Shield className="w-8 h-8 text-[#6366F1]" data-testid="logo-icon" />
            <div>
              <h1 className="text-lg font-black tracking-tight" data-testid="app-title">SHADOW AI</h1>
              <p className="text-xs text-muted-foreground uppercase tracking-widest">GOVERNANCE</p>
            </div>
          </div>
          
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                  className={`flex items-center gap-3 px-4 py-3 rounded-sm transition-colors duration-200 ${
                    isActive
                      ? "bg-[#6366F1] text-white"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium text-sm">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
      
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}