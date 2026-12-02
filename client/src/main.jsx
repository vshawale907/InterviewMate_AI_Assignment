import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <App />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3500,
                style: {
                  background: '#FFFCF7',
                  color: '#282722',
                  border: '1px solid #E5DED3',
                  borderRadius: '12px',
                  fontSize: '14px',
                  boxShadow: '0 4px 20px rgba(60, 44, 30, 0.08)',
                },
                success: {
                  iconTheme: {
                    primary: '#788269',
                    secondary: '#FFFCF7',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#C85C50',
                    secondary: '#FFFCF7',
                  },
                },
              }}
            />
          </AuthProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  </StrictMode>
);
