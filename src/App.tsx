import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { AuthLayout } from '@/components/layout/AuthLayout'
import {
  PublicOnly,
  RequireAdmin,
  RequireBusiness,
  RequireOnboarding,
} from '@/components/layout/Guards'
import LandingPage from '@/pages/public/LandingPage'
import CataloguePage from '@/pages/public/CataloguePage'
import NotFoundPage from '@/pages/NotFoundPage'
import { LoginPage, RegisterPage } from '@/pages/auth/LoginPage'
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  JoinPage,
  ResetPasswordPage,
} from '@/pages/auth/AuthMisc'
import OnboardingPage from '@/pages/onboarding/OnboardingPage'
import DashboardPage from '@/pages/app/DashboardPage'
import CustomersPage from '@/pages/app/CustomersPage'
import CustomerDetailPage from '@/pages/app/CustomerDetailPage'
import ProductsPage from '@/pages/app/ProductsPage'
import OrdersPage from '@/pages/app/OrdersPage'
import OrderCreatePage from '@/pages/app/OrderCreatePage'
import OrderDetailPage from '@/pages/app/OrderDetailPage'
import PaymentsPage from '@/pages/app/PaymentsPage'
import InvoicesPage from '@/pages/app/InvoicesPage'
import InvoiceDetailPage from '@/pages/app/InvoiceDetailPage'
import ExpensesPage from '@/pages/app/ExpensesPage'
import ReportsPage from '@/pages/app/ReportsPage'
import SettingsPage from '@/pages/app/SettingsPage'
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'
import AdminBusinessesPage from '@/pages/admin/AdminBusinessesPage'
import AdminRequestsPage from '@/pages/admin/AdminRequestsPage'
import AdminPlansPage from '@/pages/admin/AdminPlansPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function AppToaster() {
  const { resolved } = useTheme()
  return (
    <Toaster
      theme={resolved}
      position="top-right"
      richColors
      closeButton
      toastOptions={{ duration: 4000 }}
    />
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/b/:slug" element={<CataloguePage />} />

            <Route element={<PublicOnly />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>
            </Route>

            <Route element={<AuthLayout />}>
              <Route path="/auth/reset" element={<ResetPasswordPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/join/:token" element={<JoinPage />} />
            </Route>

            <Route element={<RequireOnboarding />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
            </Route>

            <Route element={<RequireBusiness />}>
              <Route element={<AppShell />}>
                <Route path="/app" element={<DashboardPage />} />
                <Route path="/app/customers" element={<CustomersPage />} />
                <Route path="/app/customers/:customerId" element={<CustomerDetailPage />} />
                <Route path="/app/products" element={<ProductsPage />} />
                <Route path="/app/orders" element={<OrdersPage />} />
                <Route path="/app/orders/new" element={<OrderCreatePage />} />
                <Route path="/app/orders/:orderId" element={<OrderDetailPage />} />
                <Route path="/app/payments" element={<PaymentsPage />} />
                <Route path="/app/invoices" element={<InvoicesPage />} />
                <Route path="/app/invoices/:invoiceId" element={<InvoiceDetailPage />} />
                <Route path="/app/expenses" element={<ExpensesPage />} />
                <Route path="/app/reports" element={<ReportsPage />} />
                <Route path="/app/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route element={<RequireAdmin />}>
              <Route element={<AppShell />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/businesses" element={<AdminBusinessesPage />} />
                <Route path="/admin/requests" element={<AdminRequestsPage />} />
                <Route path="/admin/plans" element={<AdminPlansPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <AppToaster />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}
