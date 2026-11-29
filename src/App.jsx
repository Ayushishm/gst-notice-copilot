import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { NoticesProvider } from './context/NoticesContext'
import Layout from './components/Layout'
import NoticeInbox from './pages/NoticeInbox'
import NoticeSummaryTab from './pages/NoticeSummaryTab'
import MismatchBreakdownTab from './pages/MismatchBreakdownTab'
import ReplyDrafterTab from './pages/ReplyDrafterTab'
import DashboardPage from './pages/DashboardPage'
import GstReturnsPage from './pages/GstReturnsPage'
import ReconciliationPage from './pages/ReconciliationPage'
import EInvoicingPage from './pages/EInvoicingPage'
import EwayBillsPage from './pages/EwayBillsPage'
import VendorsPage from './pages/VendorsPage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <BrowserRouter>
      <NoticesProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<NoticeInbox />} />
            <Route path="/notice/:id" element={<NoticeSummaryTab />} />
            <Route path="/notice/:id/breakdown" element={<MismatchBreakdownTab />} />
            <Route path="/notice/:id/reply" element={<ReplyDrafterTab />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/returns" element={<GstReturnsPage />} />
            <Route path="/reconciliation" element={<ReconciliationPage />} />
            <Route path="/e-invoicing" element={<EInvoicingPage />} />
            <Route path="/e-way-bills" element={<EwayBillsPage />} />
            <Route path="/vendors" element={<VendorsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </NoticesProvider>
    </BrowserRouter>
  )
}
