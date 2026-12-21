
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  Wallet,
  BarChart3,
  Settings,
  Search,
  Menu,
  School,
  ChevronDown,
  X,
} from 'lucide-react'

import './DashboardLayout.css'

const navigation = [
  {
    title: 'OVERVIEW',
    items: [
      { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    ],
  },
  {
    title: 'SCHOOL MANAGEMENT',
    items: [
      { name: 'Students', path: '/students', icon: GraduationCap },
      { name: 'Staff', path: '/staff', icon: Users },
      { name: 'Academics', path: '/academics', icon: BookOpen },
      { name: 'Attendance', path: '/attendance', icon: CalendarCheck },
      { name: 'Finance', path: '/finance', icon: Wallet },
      { name: 'Reports', path: '/reports', icon: BarChart3 },
    ],
  },
]

function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  function closeSidebar() {
    setIsSidebarOpen(false)
  }

  return (
    <div className="dashboard-layout">
      {/* Mobile sidebar backdrop */}
      {isSidebarOpen && (
        <button
          className="sidebar-backdrop"
          onClick={closeSidebar}
          aria-label="Close navigation menu"
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${isSidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <School size={23} />
          </div>

          <div className="brand-text">
            <h2>EduManage</h2>
            <span>SCHOOL MANAGEMENT</span>
          </div>

          <button
            className="sidebar-close-button"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        {/* School selector */}
        <button className="school-selector" type="button">
          <div className="school-avatar">GS</div>

          <div className="school-info">
            <strong>Greenfield Schools</strong>
            <span>School workspace</span>
          </div>

          <ChevronDown size={15} />
        </button>

        {/* Main navigation */}
        <nav className="sidebar-navigation">
          {navigation.map((section) => (
            <div className="nav-section" key={section.title}>
              <p className="nav-section-title">{section.title}</p>

              {section.items.map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={closeSidebar}
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'active' : ''}`
                    }
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    <span>{item.name}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar bottom */}
        <div className="sidebar-bottom">
          <NavLink
            to="/settings"
            onClick={closeSidebar}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </NavLink>

          <div className="sidebar-profile">
            <strong>School Admin</strong>
            <span>Administrator</span>
          </div>
        </div>
      </aside>

      {/* Main application area */}
      <div className="dashboard-main">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={isSidebarOpen}
          >
            <Menu size={22} />
          </button>

          <div className="topbar-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search anything"
            />
          </div>

          <div className="topbar-actions">
            <div className="topbar-user">
              <Users size={15} />
              <span>School Admin</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
