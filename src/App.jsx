import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { MasterRoutes } from './routes/MasterRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <MasterRoutes />
    </BrowserRouter>
  );
}
