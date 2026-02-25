import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import Router from './Router';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <LanguageProvider>
      <AuthProvider>
        {/*
          In packaged Electron apps we load the UI via file://, which makes the URL pathname
          look like /C:/.../index.html and can break BrowserRouter route matching.
          HashRouter works reliably for file://.
        */}
        {window.location.protocol === 'file:' ? (
          <HashRouter>
            <Router />
          </HashRouter>
        ) : (
          <BrowserRouter>
            <Router />
          </BrowserRouter>
        )}
      </AuthProvider>
    </LanguageProvider>
  </React.StrictMode>
);
