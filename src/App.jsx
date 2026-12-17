import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import CompanyDirectoryPage from "./pages/CompanyDirectoryPage";
import CompanyDetailsPage from "./pages/CompanyDetailsPage";
import ContactsListPage from "./pages/ContactsListPage";
import BulkUploadPage from "./pages/BulkUploadPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import EmailListPage from "./pages/EmailListPage";
import UserAccessPage from "./pages/UserAccessPage";
import UserLogsPage from "./pages/UserLogsPage";
import UsersPage from "./pages/UsersPage";
import { Outlet, useLocation } from "react-router-dom";
import { hasPermission, isAuthenticated, isAdmin } from "./services/authService";
import ManagePassword from "./pages/ManagePassword";
import ResetPassword from "./pages/ResetPassword";
import ForgotPassword from "./pages/ForgotPassword";
import EmployeePanel from "./pages/qrCodeGeneration/EmployeePanel";
import EmployeeCardView from "./pages/qrCodeGeneration/EmployeeCardView";
import PublicEmployeeView from "./pages/qrCodeGeneration/PublicEmployeeView";
import CompanySignature from "./pages/CompanySignature";
import EmployeeImageUpload from "./pages/EmployeeImageUpload";
import OBSheetTable from "./pages/OBSheetPanel/OBSheetTable";
import IncentiveDashboard    from "./pages/OBSheetPanel/incentives/IncentiveDashboard";
import IncentiveSchemes      from "./pages/OBSheetPanel/incentives/IncentiveSchemes";
import SchemeDetails         from "./pages/OBSheetPanel/incentives/SchemeDetails";
import IncentiveOrders       from "./pages/OBSheetPanel/incentives/IncentiveOrders";
import OrderForm             from "./pages/OBSheetPanel/incentives/OrderForm";
import IncentiveCalculations from "./pages/OBSheetPanel/incentives/IncentiveCalculations";
import EmployeeTargets       from "./pages/OBSheetPanel/incentives/EmployeeTargets";
import EmployeeOrdersPanel   from "./pages/OBSheetPanel/incentives/EmployeeOrdersPanel";
import ServiceCallsPage      from "./pages/ServiceCallsPage";
import SalesBillingLayout        from "./pages/SalesBilling/SalesBillingLayout";
import { RequireScreen, SalesBillingHome } from "./pages/SalesBilling/SalesBillingGuards";
import MyBillingPage             from "./pages/SalesBilling/MyBillingPage";
import AllBillingDataPage        from "./pages/SalesBilling/AllBillingDataPage";
import SalesBillingDashboardPage from "./pages/SalesBilling/SalesBillingDashboardPage";
import ManageEntriesPage         from "./pages/SalesBilling/ManageEntriesPage";
import ManageRolesPage           from "./pages/SalesBilling/ManageRolesPage";

function RequireAuth() {
  const location = useLocation();
  const navigate = useNavigate();

  // Listen for auth changes across tabs (logout/login)
  useEffect(() => {
    function handleStorageChange(e) {
      // If token or auth_session is removed, redirect to login
      if ((e.key === "token" || e.key === "auth_session") && !e.newValue) {
        navigate("/login", { replace: true });
      }
      // If token is added in another tab, refresh the page to update auth state
      if (e.key === "token" && e.newValue && !isAuthenticated()) {
        window.location.reload();
      }
    }

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [navigate]);

  return isAuthenticated() ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

function PublicLogin() {
  return isAuthenticated() ? <Navigate to="/dashboard" replace /> : <LoginPage />;
}

function RequirePermission({ moduleKey }) {
  return hasPermission(moduleKey) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function RequireAdmin() {
  return isAdmin() ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<PublicLogin />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        
        {/* Public Employee Verification (QR Code Scan Destination) */}
        <Route path="/employee" element={<PublicEmployeeView />} />
        <Route path="/employee/:employeeId" element={<PublicEmployeeView />} />
         {/* <Route path="/image-upload" element={<EmployeeImageUpload />} /> */}

        {/* Protected Routes */}
        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/companies" element={<CompanyDirectoryPage />} />
            <Route path="/companies/:companyId" element={<CompanyDetailsPage />} />
            <Route path="/contacts" element={<ContactsListPage />} />
            <Route path="/emails" element={<EmailListPage />} />
            <Route path="/password" element={<ManagePassword />} />
            <Route path="/signature" element={<CompanySignature />} />
            {/* HR Management Module - Admin Only */}
          
            <Route path="/hr-management" element={<EmployeePanel />} />
            <Route path="/hr-management/card/:id" element={<EmployeeCardView />} />
           
            
            <Route element={<RequirePermission moduleKey="bulk_upload" />}>
              <Route path="/bulk-upload" element={<BulkUploadPage />} />
            </Route>
            <Route element={<RequirePermission moduleKey="bulk_upload" />}>
              <Route path="/ob-sheet" element={<OBSheetTable />} />
            </Route>

            <Route element={<RequirePermission moduleKey="service_calls" />}>
              <Route path="/service-calls" element={<ServiceCallsPage />} />
            </Route>

            {/* Sales Billing - screens shown per /api/sales-billing/me; the server checks roles on every request */}
            <Route element={<RequirePermission moduleKey="sales_billing" />}>
              <Route path="/sales-billing" element={<SalesBillingLayout />}>
                <Route index element={<SalesBillingHome />} />
                <Route path="my" element={<RequireScreen screen="my_billing"><MyBillingPage /></RequireScreen>} />
                <Route path="data" element={<RequireScreen screen="all_billing_data"><AllBillingDataPage /></RequireScreen>} />
                <Route path="dashboard" element={<RequireScreen screen="dashboard"><SalesBillingDashboardPage /></RequireScreen>} />
                <Route path="manage" element={<RequireScreen screen="manage_entries"><ManageEntriesPage /></RequireScreen>} />
                <Route path="roles" element={<RequireScreen screen="manage_roles"><ManageRolesPage /></RequireScreen>} />
                <Route path="*" element={<SalesBillingHome />} />
              </Route>
            </Route>

            {/* Sales Incentive Management */}
            <Route path="/ob-sheet/incentives"                         element={<IncentiveDashboard />} />
            <Route path="/ob-sheet/incentives/schemes"                 element={<IncentiveSchemes />} />
            <Route path="/ob-sheet/incentives/schemes/:schemeId"       element={<SchemeDetails />} />
            <Route path="/ob-sheet/incentives/orders"                  element={<IncentiveOrders />} />
            <Route path="/ob-sheet/incentives/orders/new"              element={<OrderForm />} />
            <Route path="/ob-sheet/incentives/orders/:id/edit"         element={<OrderForm />} />
            <Route path="/ob-sheet/incentives/calculations"            element={<IncentiveCalculations />} />
            <Route path="/ob-sheet/incentives/targets"                   element={<EmployeeTargets />} />
            <Route path="/ob-sheet/incentives/employee-orders"           element={<EmployeeOrdersPanel />} />
            
            {/* Admin-only routes */}
            <Route element={<RequireAdmin />}>
              <Route path="/users" element={<UsersPage />} />
              <Route path="/user-access" element={<UserAccessPage />} />
              <Route path="/user-logs" element={<UserLogsPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
