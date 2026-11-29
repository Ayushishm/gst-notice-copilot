import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { NoticesProvider } from './context/NoticesContext'
import Layout from './components/Layout'
import NoticeInbox from './pages/NoticeInbox'
import NoticeSummaryTab from './pages/NoticeSummaryTab'
import MismatchBreakdownTab from './pages/MismatchBreakdownTab'
import ReplyDrafterTab from './pages/ReplyDrafterTab'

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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </NoticesProvider>
    </BrowserRouter>
  )
}
