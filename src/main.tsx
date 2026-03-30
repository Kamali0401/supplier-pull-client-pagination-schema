import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import SupplierSetupPage from './modules/suppliers/pages/SupplierSetupPage';
import SupplierMappingPage from './modules/suppliers/pages/SupplierMappingPage';

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Navigate to="/suppliers/new" replace />} />
      <Route path="/suppliers/new" element={<SupplierSetupPage />} />
      <Route path="/suppliers/:supplierCode/mapping" element={<SupplierMappingPage />} />
    </Routes>
  </BrowserRouter>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
