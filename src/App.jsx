import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/dashboard/DashboardPage';
import CustomerPage from './pages/customers/CustomerPage';
import CreateCustomerPage from './pages/customers/CreateCustomerPage';
import CustomerDetailsPage from './pages/customers/CustomerDetailsPage';
import SalesPage from './pages/sales/SalesPage';
import CreateSalesOrderPage from './pages/sales/CreateSalesOrderPage';
import SalesOrderDetailPage from './pages/sales/SalesOrderDetailPage';
import CreateQuotePage from './pages/sales/CreateQuotePage';
import QuoteDetailPage from './pages/sales/QuoteDetailPage';
import QuotesPage from './pages/sales/QuotesPage';
import InvoicesPage from './pages/sales/InvoicesPage';
import CreateInvoicePage from './pages/sales/CreateInvoicePage';
import InvoiceDetailPage from './pages/sales/InvoiceDetailPage';
import VendorsPage from './pages/vendors/VendorsPage';
import CreateVendorPage from './pages/vendors/CreateVendorPage';
import VendorDetailsPage from './pages/vendors/VendorDetailsPage';
import PurchasePage from './pages/purchase/PurchasePage';
import CreatePurchaseOrderPage from './pages/purchase/CreatePurchaseOrderPage';
import PurchaseOrderDetailPage from './pages/purchase/PurchaseOrderDetailPage';
import CreateExpensePage from './pages/purchase/CreateExpensePage';
import ExpenseDetailPage from './pages/purchase/ExpenseDetailPage';
import CreateBillPage from './pages/purchase/CreateBillPage';
import BillDetailPage from './pages/purchase/BillDetailPage';
import ProcurementDetailPage from './pages/purchase/ProcurementDetailPage';
import CreateProcurementPage from './pages/purchase/CreateProcurementPage';
import ProductionPage from './pages/production/ProductionPage';
import CreateManufacturingPage from './pages/production/CreateManufacturingPage';
import ManufacturingOrderDetailsPage from './pages/production/ManufacturingOrderDetailsPage';
import ManufacturingCalendarPage from './pages/ManufacturingCalendar/ManufacturingCalendarPage';
import CreateMachinePage from './pages/machine/CreateMachinePage';
import MachineDetailsPage from './pages/machine/MachineDetailsPage';
import MachinePage from './pages/machine/MachinePage';
import CorrugatorJobDetailsPage from './pages/production/CorrugatorJobDetailsPage';
import UserManagementPage from './pages/user-management/UserManagementPage';
import InventoryPage from './pages/inventory/InventoryPage';
import CreateInventoryItemPage from './pages/inventory/CreateInventoryItemPage';
import InventoryItemDetailPage from './pages/inventory/InventoryItemDetailPage';
import InventoryControlPage from './pages/inventory/InventoryControlPage';
import CreateInventoryControlPage from './pages/inventory/CreateInventoryControlPage';
import InventoryControlDetailPage from './pages/inventory/InventoryControlDetailPage';
import SupplyChainPage from './pages/supply-chain/Supplychain';
import CreatePackagePage from './pages/supply-chain/Createpackagepage';
import PackageDetailsPage from './pages/supply-chain/Packagedetailspage';
import CreateShipmentPage from './pages/supply-chain/Createshipmentpage';
import ShipmentDetailsPage from './pages/supply-chain/Shipmentdetailspage';
import LoginPage from './pages/auth/LoginPage';
import SetupPasswordPage from './pages/auth/SetupPasswordPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleRoute from './components/auth/RoleRoute';
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/setup-password" element={<SetupPasswordPage />} />
          <Route path="/reset-password" element={<SetupPasswordPage />} />

          {/* Protected Application Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<MainLayout />}>
              {/* Dashboard Route */}
              <Route element={<RoleRoute module="dashboard" />}>
                <Route index element={<DashboardPage />} />
              </Route>

              {/* Customer Routes */}
              <Route element={<RoleRoute module="customers" />}>
                <Route path="customers" element={<CustomerPage />} />
                <Route path="customers/new" element={<CreateCustomerPage />} />
                <Route path="customers/:customerId" element={<CustomerDetailsPage />} />
                <Route path="customers/:customerId/edit" element={<CreateCustomerPage />} />
              </Route>

              {/* Calendar Route */}
              <Route element={<RoleRoute module="calendar" />}>
                <Route path="calendar" element={<ManufacturingCalendarPage />} />
              </Route>

              {/* Sales Routes */}
              <Route element={<RoleRoute module="sales" />}>
                <Route path="sales" element={<Navigate to="/sales/quotes" replace />} />
                <Route path="sales/orders" element={<SalesPage />} />
                <Route path="sales/new" element={<CreateSalesOrderPage />} />
                <Route path="sales/order/:id" element={<SalesOrderDetailPage />} />
                <Route path="sales/quotes" element={<QuotesPage />} />
                <Route path="sales/quotes/new" element={<CreateQuotePage />} />
                <Route path="sales/quotes/:id" element={<QuoteDetailPage />} />
                <Route path="sales/quotes/:id/edit" element={<CreateQuotePage />} />
                <Route path="sales/invoices" element={<InvoicesPage />} />
                <Route path="sales/invoices/new" element={<CreateInvoicePage />} />
                <Route path="sales/invoices/:id" element={<InvoiceDetailPage />} />
              </Route>

              {/* Vendor Routes */}
              <Route element={<RoleRoute module="vendors" />}>
                <Route path="vendors" element={<VendorsPage />} />
                <Route path="vendors/new" element={<CreateVendorPage />} />
                <Route path="vendors/:id" element={<VendorDetailsPage />} />
                <Route path="vendors/:id/edit" element={<CreateVendorPage />} />
              </Route>

              {/* Purchase Routes */}
              <Route element={<RoleRoute module="purchase" />}>
                <Route path="purchase" element={<PurchasePage />} />
                <Route path="purchase/new" element={<CreatePurchaseOrderPage />} />
                <Route path="purchase/order/:id" element={<PurchaseOrderDetailPage />} />
                <Route path="purchase/expense/new" element={<CreateExpensePage />} />
                <Route path="purchase/expense/:id" element={<ExpenseDetailPage />} />
                <Route path="purchase/bill/new" element={<CreateBillPage />} />
                <Route path="purchase/bill/:id" element={<BillDetailPage />} />
                <Route path="purchase/procurement/new" element={<CreateProcurementPage />} />
                <Route path="purchase/procurement/:id" element={<ProcurementDetailPage />} />
              </Route>

              {/* Inventory Routes */}
              <Route element={<RoleRoute module="inventory" />}>
                <Route path="inventory" element={<InventoryPage />} />
                <Route path="inventory/control" element={<InventoryControlPage />} />
                <Route path="inventory/control/new" element={<CreateInventoryControlPage />} />
                <Route path="inventory/control/:id" element={<InventoryControlDetailPage />} />
                <Route path="inventory/new" element={<CreateInventoryItemPage />} />
                <Route path="inventory/:id" element={<InventoryItemDetailPage />} />
              </Route>

              {/* Production Routes (Job Cards allowed for Operator, Manufacturing Orders restricted) */}
              <Route element={<RoleRoute module="production_any" />}>
                <Route path="production" element={<ProductionPage />} />
                <Route path="production/job-card/:id" element={<CorrugatorJobDetailsPage />} />
              </Route>
              <Route element={<RoleRoute module="production" />}>
                <Route path="production/manufacturing/new" element={<CreateManufacturingPage />} />
                <Route path="production/manufacturing/:id" element={<ManufacturingOrderDetailsPage />} />
              </Route>

              {/* Machine Routes */}
              <Route element={<RoleRoute module="machine" />}>
                <Route path="machine" element={<MachinePage />} />
                <Route path="machine/new" element={<CreateMachinePage />} />
                <Route path="machine/:id" element={<MachineDetailsPage />} />
              </Route>

              {/* Supply Chain Routes */}
              <Route element={<RoleRoute module="supply_chain" />}>
                <Route path="supply-chain" element={<SupplyChainPage />} />
                <Route path="supply-chain/packages/new" element={<CreatePackagePage />} />
                <Route path="supply-chain/packages/:id" element={<PackageDetailsPage />} />
                <Route path="supply-chain/shipments/new" element={<CreateShipmentPage />} />
                <Route path="supply-chain/shipments/:id" element={<ShipmentDetailsPage />} />
              </Route>

              {/* User Management Route */}
              <Route element={<RoleRoute module="user_management" />}>
                <Route path="user-management" element={<UserManagementPage />} />
              </Route>
            </Route>
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
