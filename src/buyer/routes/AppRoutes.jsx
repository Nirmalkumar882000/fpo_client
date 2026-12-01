import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useBuyerAuth } from '../context/AuthContext';
import { BuyerLayout } from '../layouts/BuyerLayout';

// Pages
import { Home } from '../pages/home/Home';
import { Shop } from '../pages/shop/Shop';
import { Categories, CategoryDetail } from '../pages/categories/Categories';
import { ProductDetail } from '../pages/product-details/ProductDetail';
import { Cart } from '../pages/cart/Cart';
import { Checkout } from '../pages/checkout/Checkout';
import { Payment } from '../pages/payment/Payment';
import { PaymentSuccess } from '../pages/payment/PaymentSuccess';
import { PaymentFailed } from '../pages/payment/PaymentFailed';
import { Orders } from '../pages/orders/Orders';
import { OrderDetail } from '../pages/orders/OrderDetail';
import { Invoices } from '../pages/invoices/Invoices';
import { Complaints } from '../pages/complaints/Complaints';
import { Profile } from '../pages/profile/Profile';
import { Wishlist } from '../pages/profile/Wishlist';
import { WholesaleOrders } from '../pages/wholesale/WholesaleOrders';
import { SyncPage } from '../pages/sync/SyncPage';
import { Login } from '../pages/auth/Login';
import { Register } from '../pages/auth/Register';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useBuyerAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/buyer/login" state={{ from: location }} replace />;
  }

  return children;
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Standalone Auth Routes */}
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />

      {/* Main Marketplace Layout */}
      <Route element={<BuyerLayout />}>
        {/* Public Browsing */}
        <Route path="/" element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="categories" element={<Categories />} />
        <Route path="category/:id" element={<CategoryDetail />} />
        <Route path="product/:id" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="wholesale" element={<WholesaleOrders />} />
        <Route path="sync" element={<SyncPage />} />

        {/* Protected Checkout & Transaction Flow */}
        <Route
          path="checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="payment"
          element={
            <ProtectedRoute>
              <Payment />
            </ProtectedRoute>
          }
        />
        <Route path="payment-success" element={<PaymentSuccess />} />
        <Route path="payment-failed" element={<PaymentFailed />} />

        {/* Protected Buyer Account & Order History */}
        <Route
          path="orders"
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:id"
          element={
            <ProtectedRoute>
              <OrderDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="invoices"
          element={
            <ProtectedRoute>
              <Invoices />
            </ProtectedRoute>
          }
        />
        <Route
          path="complaints"
          element={
            <ProtectedRoute>
              <Complaints />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="" replace />} />
      </Route>
    </Routes>
  );
};
