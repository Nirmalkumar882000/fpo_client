import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LandingHub } from '../shared/components/LandingHub';
import { PortalSwitchBanner } from '../shared/components/PortalSwitchBanner';

// Agent Sub-App Providers & Routes
import { AuthProvider as AgentAuthProvider } from '../agent/context/AuthContext';
import { AppProvider as AgentAppProvider } from '../agent/context/AppContext';
import { AppRoutes as AgentAppRoutes } from '../agent/routes/AppRoutes';

// Buyer Sub-App Providers & Routes
import { BuyerAuthProvider } from '../buyer/context/AuthContext';
import { BuyerProvider } from '../buyer/context/BuyerContext';
import { CartProvider } from '../buyer/context/CartContext';
import { AppRoutes as BuyerAppRoutes } from '../buyer/routes/AppRoutes';

// Seamless redirect helpers that preserve pathname and search parameters
const RedirectToAgent = () => {
  const location = useLocation();
  return <Navigate to={`/agent${location.pathname}${location.search}`} replace />;
};

const RedirectToBuyer = () => {
  const location = useLocation();
  return <Navigate to={`/buyer${location.pathname}${location.search}`} replace />;
};

export const MasterRoutes = () => {
  return (
    <>
      <PortalSwitchBanner />
      <Routes>
        {/* Landing Hub (Single Entry Point) */}
        <Route path="/" element={<LandingHub />} />

        {/* FPO Agent ERP Portal */}
        <Route
          path="/agent/*"
          element={
            <AgentAuthProvider>
              <AgentAppProvider>
                <AgentAppRoutes />
              </AgentAppProvider>
            </AgentAuthProvider>
          }
        />

        {/* Buyer Produce Marketplace */}
        <Route
          path="/buyer/*"
          element={
            <BuyerAuthProvider>
              <BuyerProvider>
                <CartProvider>
                  <BuyerAppRoutes />
                </CartProvider>
              </BuyerProvider>
            </BuyerAuthProvider>
          }
        />

        {/* Agent Route Aliases (Safe direct navigation preserving search params) */}
        <Route path="/dashboard" element={<RedirectToAgent />} />
        <Route path="/fpo-profile" element={<RedirectToAgent />} />
        <Route path="/suppliers" element={<RedirectToAgent />} />
        <Route path="/suppliers/*" element={<RedirectToAgent />} />
        <Route path="/offers" element={<RedirectToAgent />} />
        <Route path="/offers/*" element={<RedirectToAgent />} />
        <Route path="/quality-control" element={<RedirectToAgent />} />
        <Route path="/inventory" element={<RedirectToAgent />} />
        <Route path="/inventory/*" element={<RedirectToAgent />} />
        <Route path="/pricing" element={<RedirectToAgent />} />
        <Route path="/catalogue" element={<RedirectToAgent />} />
        <Route path="/products" element={<RedirectToAgent />} />
        <Route path="/clients" element={<RedirectToAgent />} />
        <Route path="/clients/*" element={<RedirectToAgent />} />
        <Route path="/orders" element={<RedirectToAgent />} />
        <Route path="/orders/*" element={<RedirectToAgent />} />
        <Route path="/manual-orders" element={<RedirectToAgent />} />
        <Route path="/delivery" element={<RedirectToAgent />} />
        <Route path="/delivery/*" element={<RedirectToAgent />} />
        <Route path="/delivery-challans" element={<RedirectToAgent />} />
        <Route path="/invoices" element={<RedirectToAgent />} />
        <Route path="/accounts" element={<RedirectToAgent />} />
        <Route path="/supplier-payments" element={<RedirectToAgent />} />
        <Route path="/commission" element={<RedirectToAgent />} />
        <Route path="/complaints" element={<RedirectToAgent />} />
        <Route path="/reports" element={<RedirectToAgent />} />
        <Route path="/settings" element={<RedirectToAgent />} />
        <Route path="/data-management" element={<RedirectToAgent />} />

        {/* Buyer Route Aliases (Safe direct navigation preserving search params) */}
        <Route path="/shop" element={<RedirectToBuyer />} />
        <Route path="/categories" element={<RedirectToBuyer />} />
        <Route path="/category/*" element={<RedirectToBuyer />} />
        <Route path="/product/*" element={<RedirectToBuyer />} />
        <Route path="/cart" element={<RedirectToBuyer />} />
        <Route path="/wishlist" element={<RedirectToBuyer />} />
        <Route path="/wholesale" element={<RedirectToBuyer />} />
        <Route path="/sync" element={<RedirectToBuyer />} />
        <Route path="/checkout" element={<RedirectToBuyer />} />
        <Route path="/payment" element={<RedirectToBuyer />} />
        <Route path="/payment-success" element={<RedirectToBuyer />} />
        <Route path="/payment-failed" element={<RedirectToBuyer />} />

        {/* Fallback to Landing Hub */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};
