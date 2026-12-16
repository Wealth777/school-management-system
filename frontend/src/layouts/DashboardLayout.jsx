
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
  Bell,
  Search,
  Menu,
  School,
  ChevronDown,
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
  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">
            <School size={24} />
          </div>

          <div className="brand-text">
            <h2>EduManage</h2>
            <span>SCHOOL MANAGEMENT</span>
          </div>
        </div>

        <div className="school-selector">
          <div className="school-avatar">GS</div>
          <div className="school-info">
            <strong>Greenfield Schools</strong>
            <span>Administrator</span>
          </div>
          <ChevronDown size={16} />
        </div>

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
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'active' : ''}`
                    }
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{item.name}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <NavLink to="/settings" className="nav-link">
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>

          <div className="sidebar-profile">
            <div className="profile-avatar">AD</div>
            <div className="profile-info">
              <strong>School Admin</strong>
              <span>Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <button className="mobile-menu-button" aria-label="Open menu">
            <Menu size={22} />
          </button>

          <div className="topbar-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search anything"
            />
            <kbd>⌘ K</kbd>
          </div>

          <div className="topbar-actions">
            <button className="notification-button" aria-label="Notifications">
              <Bell size={20} />
              <span className="notification-dot" />
            </button>

            <div className="topbar-divider" />

            <div className="topbar-user">
              <div className="profile-avatar">AD</div>
              <div className="profile-info">
                <strong>School Admin</strong>
                <span>Administrator</span>
              </div>
              <ChevronDown size={16} />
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
