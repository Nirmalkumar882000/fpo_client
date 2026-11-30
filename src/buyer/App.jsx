import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { BuyerAuthProvider } from './context/AuthContext';
import { BuyerProvider } from './context/BuyerContext';
import { CartProvider } from './context/CartContext';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <BuyerAuthProvider>
        <BuyerProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </BuyerProvider>
      </BuyerAuthProvider>
    </BrowserRouter>
  );
}
