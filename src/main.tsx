import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { RouterProvider } from './lib/router';
import { CartProvider } from './lib/cart';
import { AdminAuthProvider } from './admin/auth';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <RouterProvider>
    <AdminAuthProvider>
      <CartProvider>
        <App />
      </CartProvider>
    </AdminAuthProvider>
  </RouterProvider>,
);
