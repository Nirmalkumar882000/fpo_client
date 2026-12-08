import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { unifiedStorageService } from './shared/services/unifiedStorageService';
import './index.css';

// Must run before any context reads localStorage: replaces legacy dummy data
// with the Product Catalogue master seed (one-time, versioned).
unifiedStorageService.ensureCatalogueMaster();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
