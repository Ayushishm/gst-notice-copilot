import { Link, useLocation } from 'react-router-dom'
import {
  LayoutGrid,
  FileText,
  ArrowLeftRight,
  Receipt,
  Truck,
  Sparkles,
  Users,
  BarChart2,
  Settings,
  Search,
  ChevronDown,
} from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import UploadNoticeModal from './UploadNoticeModal'

const TOP_NAV = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutGrid },
  { label: 'GST Returns', path: '/returns', icon: FileText },
  { label: 'Reconciliation', path: '/reconciliation', icon: ArrowLeftRight },
  { label: 'E-invoicing', path: '/e-invoicing', icon: Receipt },
  { label: 'E-way bills', path: '/e-way-bills', icon: Truck },
]

const BOTTOM_NAV = [
  { label: 'Vendors', path: '/vendors', icon: Users },
  { label: 'Reports', path: '/reports', icon: BarChart2 },
]

export default function Layout({ children }) {
  const location = useLocation()
  const {
    selectedGstin,
    setSelectedGstin,
    searchQuery,
    setSearchQuery,
    uniqueGstins,
    openNoticeCount,
    settings,
  } = useNotices()

  const isNoticesActive =
    location.pathname === '/' || location.pathname.startsWith('/notice/')

  const navLinkClass = (active) =>
    active
      ? 'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-semibold bg-[#1A3362] text-white border border-blue-400/20 shadow-xs transition-colors'
      : 'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-300/90 hover:bg-white/5 hover:text-white transition-colors'

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0F172A]">
      {/* Left dark navy sidebar */}
      <aside className="w-[224px] shrink-0 bg-[#0C1D3D] text-slate-300 flex flex-col justify-between select-none">
        <div>
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 px-4 pt-4 pb-5">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center text-white font-bold text-xs tracking-tight shadow-sm">
              MI
            </div>
            <div className="leading-tight">
              <div className="text-[13.5px] font-semibold text-white">Masters India</div>
              <div className="text-[11px] text-slate-400">GST Compliance</div>
            </div>
          </Link>

          {/* Primary navigation */}
          <nav className="px-2.5 space-y-0.5">
            {TOP_NAV.map((item) => {
              const Icon = item.icon
              const active = location.pathname === item.path
              return (
                <Link key={item.label} to={item.path} className={navLinkClass(active)}>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-blue-300' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              )
            })}

            <div className="px-3 pt-5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400/75">
              NOTICES
            </div>

            <Link
              to="/"
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors ${
                isNoticesActive
                  ? 'bg-[#1A3362] text-white border border-blue-400/20 shadow-xs'
                  : 'text-slate-300/90 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles
                  className={`w-4 h-4 shrink-0 ${
                    isNoticesActive ? 'text-blue-300' : 'text-slate-400'
                  }`}
                />
                <span className="text-[13px] font-semibold leading-tight">
                  GST Notice
                  <br />
                  Copilot
                </span>
              </div>
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#2563EB] text-white text-[11px] font-semibold flex items-center justify-center">
                {openNoticeCount}
              </span>
            </Link>

            <div className="pt-1 space-y-0.5">
              {BOTTOM_NAV.map((item) => {
                const Icon = item.icon
                const active = location.pathname === item.path
                return (
                  <Link key={item.label} to={item.path} className={navLinkClass(active)}>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-300' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </nav>
        </div>

        {/* Bottom settings */}
        <div className="px-2.5 pb-4 pt-3 border-t border-white/10">
          <Link to="/settings" className={navLinkClass(location.pathname === '/settings')}>
            <Settings
              className={`w-4 h-4 shrink-0 ${
                location.pathname === '/settings' ? 'text-blue-300' : 'text-slate-400'
              }`}
            />
            <span>Settings</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top White Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-7 flex items-center justify-between gap-4 shrink-0">
          <div className="text-[13.5px] font-medium text-slate-700 truncate">
            {settings?.companyName || 'Vardhan Autotech Ltd'}
          </div>

          <div className="flex items-center gap-3">
            {/* GSTIN dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-slate-400 font-medium">GSTIN</span>
              <div className="relative">
                <select
                  aria-label="Filter by GSTIN"
                  value={selectedGstin}
                  onChange={(e) => setSelectedGstin(e.target.value)}
                  className="appearance-none bg-white border border-slate-200 rounded-lg pl-3 pr-8 py-1.5 text-[12.5px] font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                >
                  <option value="ALL">All GSTINs ({uniqueGstins.length})</option>
                  {uniqueGstins.map((g) => (
                    <option key={g.gstin} value={g.gstin}>
                      {g.gstin} ({g.state})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Search input */}
            <div className="relative w-60 hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notice, vendor, invoice..."
                className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200/80">
              <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 text-blue-700 font-semibold text-[11px] flex items-center justify-center shrink-0">
                RM
              </div>
              <div className="leading-tight hidden sm:block">
                <div className="text-[12.5px] font-semibold text-slate-800">Rohit Malhotra</div>
                <div className="text-[11px] text-slate-400">Sr Manager – Indirect Tax</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-7 py-6 max-w-[1360px] w-full mx-auto">{children}</main>
      </div>

      <UploadNoticeModal />
    </div>
  )
}
