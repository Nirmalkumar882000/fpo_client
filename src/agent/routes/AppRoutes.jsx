import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';

import { Login } from '../pages/auth/Login';
import { Dashboard } from '../pages/dashboard/Dashboard';
import { FpoProfile } from '../pages/suppliers/FpoProfile';
import { SuppliersList } from '../pages/suppliers/SuppliersList';
import { SupplierDetail } from '../pages/suppliers/SupplierDetail';
import { OffersList } from '../pages/offers/OffersList';
import { CreateOffer } from '../pages/offers/CreateOffer';
// import { QualityControlList } from '../pages/quality-control/QualityControlList';
import { InventoryManagement } from '../pages/inventory/InventoryManagement';
import { PricingManagement } from '../pages/pricing/PricingManagement';
import { DiscountManagement } from '../pages/pricing/DiscountManagement';
import { CatalogueList } from '../pages/products/CatalogueList';
import { ProductDetailsList } from '../pages/products/ProductDetailsList';
import { ClientsList } from '../pages/clients/ClientsList';
import { OrdersList } from '../pages/orders/OrdersList';
import { OrderDetail } from '../pages/orders/OrderDetail';
import { ManualOrderEntry } from '../pages/orders/ManualOrderEntry';
import { DeliveryList } from '../pages/delivery/DeliveryList';
import { InvoiceList } from '../pages/invoices/InvoiceList';
import { AccountsLedger } from '../pages/payments/AccountsLedger';
import { ComplaintsList } from '../pages/complaints/ComplaintsList';
import { ReportsHub } from '../pages/reports/ReportsHub';
import { CommunicationLog } from '../pages/reports/CommunicationLog';
import { OpenDecisionsSettings } from '../pages/settings/OpenDecisionsSettings';
import { DataManagement } from '../pages/settings/DataManagement';

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/agent/login" replace />;
  return children;
};

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="login" element={<Login />} />

      {/* Protected Dashboard Layout */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="fpo-profile" element={<FpoProfile />} />

        {/* Suppliers */}
        <Route path="suppliers" element={<SuppliersList />} />
        <Route path="suppliers/:id" element={<SupplierDetail />} />

        {/* Offers & Negotiation */}
        <Route path="offers" element={<OffersList />} />
        <Route path="offers/create" element={<CreateOffer />} />

        {/* Quality Control - Commented out for direct-to-inventory flow */}
        {/* <Route path="quality-control" element={<QualityControlList />} /> */}

        {/* Inventory */}
        <Route path="inventory" element={<InventoryManagement />} />
        <Route path="inventory/supplier-stock" element={<InventoryManagement />} />
        <Route path="inventory/fpo-stock" element={<InventoryManagement />} />

        {/* Pricing, Discounts, Catalogue & Clients */}
        <Route path="pricing" element={<PricingManagement />} />
        <Route path="discounts" element={<DiscountManagement />} />
        <Route path="catalogue" element={<CatalogueList />} />
        <Route path="product-details" element={<ProductDetailsList />} />
        <Route path="products" element={<CatalogueList />} />
        <Route path="clients" element={<ClientsList />} />

        {/* Orders */}
        <Route path="orders" element={<OrdersList />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="manual-orders" element={<ManualOrderEntry />} />

        {/* Fulfilment & Accounts */}
        <Route path="delivery" element={<DeliveryList />} />
        <Route path="delivery-challans" element={<DeliveryList />} />
        <Route path="invoices" element={<InvoiceList />} />
        <Route path="accounts" element={<AccountsLedger />} />
        <Route path="supplier-payments" element={<AccountsLedger />} />
        <Route path="commission" element={<AccountsLedger />} />

        {/* Complaints */}
        <Route path="complaints" element={<ComplaintsList />} />

        {/* Reports & Governance */}
        <Route path="reports" element={<ReportsHub />} />
        <Route path="communications" element={<CommunicationLog />} />
        <Route path="settings" element={<OpenDecisionsSettings />} />
        <Route path="data-management" element={<DataManagement />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  );
};
