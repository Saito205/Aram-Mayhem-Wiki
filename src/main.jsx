import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary, Loading } from './components/States.jsx';
import Layout from './components/Layout.jsx';
import Champions from './pages/Champions.jsx';
import './styles.css';

const Champion = lazy(() => import('./pages/Champion.jsx'));
const Augments = lazy(() => import('./pages/Augments.jsx'));
const Items = lazy(() => import('./pages/Items.jsx'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ErrorBoundary>
        <Suspense fallback={<Loading />}>
          <Layout>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<Champions />} />
                <Route path="/tuong/:key" element={<Champion />} />
                <Route path="/loi/:id?" element={<Augments />} />
                <Route path="/trang-bi/:id?" element={<Items />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Layout>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
