import { useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import CustomerShell from './components/CustomerShell';
import AdminShell from './components/AdminShell';
import ProtectedRoute from './components/ProtectedRoute';
import SeoMetadata from './components/SeoMetadata';

import OrderMenu from './pages/OrderMenu';
import Offers from './pages/Offers';
import TrackOrder from './pages/TrackOrder';
import Contact from './pages/Contact';
import Cart from './pages/Cart';
import Register from './pages/Register';
import Login from './pages/Login';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';

import Dashboard from './pages/Dashboard';
import PizzaBuilder from './pages/PizzaBuilder';
import MyOrders from './pages/MyOrders';
import Profile from './pages/Profile';
import OrderSummary from './pages/OrderSummary';
import OrderSuccess from './pages/OrderSuccess';

import AdminLogin from './pages/Admin/AdminLogin';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminOrders from './pages/Admin/AdminOrders';
import AdminInventory from './pages/Admin/AdminInventory';
import AdminMenu from './pages/Admin/AdminMenu';
import AdminCategories from './pages/Admin/AdminCategories';
import AdminCustomers from './pages/Admin/AdminCustomers';
import AdminDelivery from './pages/Admin/AdminDelivery';
import AdminCoupons from './pages/Admin/AdminCoupons';
import AdminAnalytics from './pages/Admin/AdminAnalytics';
import AdminReviews from './pages/Admin/AdminReviews';
import AdminSettings from './pages/Admin/AdminSettings';

const ROUTE_ORDER = {
  '/': 0,
  '/dashboard': 0,
  '/order': 1,
  '/build': 2,
  '/my-orders': 3,
  '/offers': 4,
  '/track': 5,
  '/cart': 6,
  '/summary': 7,
  '/contact': 8,
  '/profile': 9,
  '/login': 10,
  '/register': 11,
  '/admin/dashboard': 20,
  '/admin/orders': 21,
  '/admin/inventory': 22,
  '/admin/menu': 23,
  '/admin/categories': 24,
  '/admin/customers': 25,
  '/admin/delivery': 26,
  '/admin/coupons': 27,
  '/admin/analytics': 28,
  '/admin/reviews': 29,
  '/admin/settings': 30,
};

export default function App() {
  const { user } = useAuth();
  const location = useLocation();
  const prevIndexRef = useRef(ROUTE_ORDER[location.pathname] ?? 0);

  const currentIndex = ROUTE_ORDER[location.pathname] ?? prevIndexRef.current;
  const slideDir = currentIndex < prevIndexRef.current ? 'slide-left' : 'slide-right';

  useEffect(() => {
    prevIndexRef.current = currentIndex;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname, currentIndex]);

  const isAdminRoute = location.pathname.startsWith('/admin') && location.pathname !== '/admin/login';

  const routeElement = (
    <div key={location.pathname} className={`page-transition ${slideDir}`}>
      <Routes location={location}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/order" element={<OrderMenu />} />
        <Route path="/build" element={<PizzaBuilder />} />
        <Route path="/offers" element={<Offers />} />
        <Route path="/track" element={<TrackOrder />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/cart" element={<Cart />} />

        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        <Route path="/my-orders" element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/summary" element={<ProtectedRoute><OrderSummary /></ProtectedRoute>} />
        <Route path="/success/:orderId" element={<ProtectedRoute><OrderSuccess /></ProtectedRoute>} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute role="admin"><AdminOrders /></ProtectedRoute>} />
        <Route path="/admin/inventory" element={<ProtectedRoute role="admin"><AdminInventory /></ProtectedRoute>} />
        <Route path="/admin/menu" element={<ProtectedRoute role="admin"><AdminMenu /></ProtectedRoute>} />
        <Route path="/admin/categories" element={<ProtectedRoute role="admin"><AdminCategories /></ProtectedRoute>} />
        <Route path="/admin/customers" element={<ProtectedRoute role="admin"><AdminCustomers /></ProtectedRoute>} />
        <Route path="/admin/delivery" element={<ProtectedRoute role="admin"><AdminDelivery /></ProtectedRoute>} />
        <Route path="/admin/coupons" element={<ProtectedRoute role="admin"><AdminCoupons /></ProtectedRoute>} />
        <Route path="/admin/analytics" element={<ProtectedRoute role="admin"><AdminAnalytics /></ProtectedRoute>} />
        <Route path="/admin/reviews" element={<ProtectedRoute role="admin"><AdminReviews /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute role="admin"><AdminSettings /></ProtectedRoute>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );

  // 1. Dedicated Admin Sidebar Console
  if (isAdminRoute && user?.role === 'admin') {
    return (
      <>
        <SeoMetadata />
        <AdminShell>{routeElement}</AdminShell>
      </>
    );
  }

  // 2. Unified Customer Sidebar Workspace (Guest + Logged-in seamless!)
  return (
    <>
      <SeoMetadata />
      <CustomerShell>{routeElement}</CustomerShell>
    </>
  );
}
