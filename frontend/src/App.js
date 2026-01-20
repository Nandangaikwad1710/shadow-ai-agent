import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Dashboard from "@/pages/Dashboard";
import Employees from "@/pages/Employees";
import EmployeeDetail from "@/pages/EmployeeDetail";
import Tools from "@/pages/Tools";
import ToolDetail from "@/pages/ToolDetail";
import Policies from "@/pages/Policies";
import Reports from "@/pages/Reports";
import SubmitReport from "@/pages/SubmitReport";
import Layout from "@/components/Layout";
import "@/App.css";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="employees" element={<Employees />} />
            <Route path="employees/:id" element={<EmployeeDetail />} />
            <Route path="tools" element={<Tools />} />
            <Route path="tools/:id" element={<ToolDetail />} />
            <Route path="policies" element={<Policies />} />
            <Route path="reports" element={<Reports />} />
            <Route path="submit-report" element={<SubmitReport />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;