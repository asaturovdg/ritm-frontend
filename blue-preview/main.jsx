import React from 'react';
import { createRoot } from 'react-dom/client';
import { Preview } from './Preview.jsx';
import { AuthProvider } from '../src/components/AuthContext.jsx';

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <Preview />
  </AuthProvider>,
);
