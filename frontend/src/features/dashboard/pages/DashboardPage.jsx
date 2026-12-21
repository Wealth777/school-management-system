import '../DashboardPage.css'
import {
  Users,
  GraduationCap,
  BookOpen,
  Wallet,
  UserPlus,
  CreditCard,
  ClipboardCheck,
  UserRoundPlus,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  Clock3,
  MoreHorizontal,
} from 'lucide-react'

import {
  dashboardStats,
  recentActivities,
  attendanceOverview,
  upcomingEvents,
} from '../data/dashboardData'

const iconMap = {
  students: GraduationCap,
  staff: Users,
  classes: BookOpen,
  finance: Wallet,
}

const activityIcons = {
  admission: UserPlus,
  payment: CreditCard,
  attendance: ClipboardCheck,
  staff: UserRoundPlus,
}

function StatCard({ stat }) {
  const Icon = iconMap[stat.icon]

  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <div className={`stat-icon ${stat.color}`}>
          <Icon size={21} />
        </div>

        <button className="more-button" aria-label={`More about ${stat.title}`}>
          <MoreHorizontal size={20} />
        </button>
      </div>

      <p className="stat-title">{stat.title}</p>
      <h2 className="stat-value">{stat.value}</h2>

      <div className="stat-footer">
        <span className={`stat-change ${stat.change.startsWith('+') ? 'positive' : ''}`}>
          {stat.change.startsWith('+') && <ArrowUpRight size={14} />}
          {stat.change}
        </span>
        <span className="stat-description">{stat.description}</span>
      </div>
    </article>
  )
}

function AttendanceOverview() {
  const total = attendanceOverview.total

  const attendanceItems = [
    {
      label: 'Present',
      value: attendanceOverview.present,
      color: '#16a34a',
    },
    {
      label: 'Absent',
      value: attendanceOverview.absent,
      color: '#ef4444',
    },
    {
      label: 'Late',
      value: attendanceOverview.late,
      color: '#f59e0b',
    },
  ]

  return (
    <section className="dashboard-card attendance-card">
      <div className="section-heading">
        <div>
          <h3>Attendance Overview</h3>
          <p>Today's student attendance</p>
        </div>

        <button className="more-button" aria-label="Attendance options">
          <MoreHorizontal size={20} />
        </button>
      </div>

      <div className="attendance-total">
        <div>
          <h2>{Math.round((attendanceOverview.present / total) * 100)}%</h2>
          <p>Attendance rate</p>
        </div>
        <span className="attendance-date">
          <CalendarDays size={15} />
          Today
        </span>
      </div>

      <div className="attendance-progress">
        {attendanceItems.map((item) => (
          <div
            key={item.label}
            style={{
              width: `${(item.value / total) * 100}%`,
              backgroundColor: item.color,
            }}
          />
        ))}
      </div>

      <div className="attendance-legend">
        {attendanceItems.map((item) => (
          <div className="legend-item" key={item.label}>
            <span
              className="legend-dot"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.label}</span>
            <strong>{item.value.toLocaleString()}</strong>
          </div>
        ))}
      </div>
    </section>
  )
}

function RecentActivities() {
  return (
    <section className="dashboard-card activity-card">
      <div className="section-heading">
        <div>
          <h3>Recent Activities</h3>
          <p>Latest updates from your school</p>
        </div>

        <button className="text-button">View all</button>
      </div>

      <div className="activity-list">
        {recentActivities.map((activity) => {
          const Icon = activityIcons[activity.type]

          return (
            <div className="activity-item" key={activity.id}>
              <div className={`activity-icon ${activity.type}`}>
                <Icon size={18} />
              </div>

              <div className="activity-details">
                <h4>{activity.title}</h4>
                <p>{activity.description}</p>
                <span>
                  <Clock3 size={12} />
                  {activity.time}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function UpcomingEvents() {
  return (
    <section className="dashboard-card events-card">
      <div className="section-heading">
        <div>
          <h3>Upcoming Events</h3>
          <p>Important school dates</p>
        </div>

        <button className="text-button">View calendar</button>
      </div>

      <div className="events-list">
        {upcomingEvents.map((event) => (
          <div className="event-item" key={event.id}>
            <div className="event-date">
              <strong>{event.date}</strong>
              <span>{event.month}</span>
            </div>

            <div className="event-details">
              <h4>{event.title}</h4>
              <p>{event.description}</p>
            </div>

            <span className={`event-type ${event.type}`}>
              {event.type}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

function DashboardPage() {
  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back! Here's what's happening in your school today.</p>
        </div>

        <button className="date-filter">
          <CalendarDays size={17} />
          December 2026
        </button>
      </div>

      <section className="welcome-banner">
        <div>
          <span className="welcome-label">SCHOOL ADMINISTRATION</span>
          <h2>Welcome back, Admin! 👋</h2>
          <p>
            Here's an overview of your school's performance and activities.
          </p>
        </div>

        <div className="welcome-decoration">
          <GraduationCap size={76} strokeWidth={1.2} />
        </div>
      </section>

      <section className="stats-grid">
        {dashboardStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </section>

      <section className="dashboard-grid">
        <AttendanceOverview />
        <RecentActivities />
        <UpcomingEvents />
      </section>
    </div>
  )
}

export default DashboardPage
