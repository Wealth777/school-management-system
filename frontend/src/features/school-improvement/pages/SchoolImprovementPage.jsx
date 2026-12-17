
import {
  Plus,
  BarChart3,
  Search,
  ChevronDown,
  Check,
  ChevronRight,
} from 'lucide-react'

import './SchoolImprovementPage.css'

const improvementActions = [
  {
    id: 'AT-024',
    title: 'Drop-off plan',
    focusArea: 'Attendance',
    owner: 'Mrs. Okeke',
    reviewDate: '12 Jan 2027',
    status: 'Closed',
    statusClass: 'closed',
  },
  {
    id: 'AC-019',
    title: 'Fractions practice',
    focusArea: 'Learning',
    owner: 'Mr. Balogun',
    reviewDate: '19 Jan 2027',
    status: 'Review due',
    statusClass: 'review-due',
  },
  {
    id: 'OP-008',
    title: 'Morning handover',
    focusArea: 'Operations',
    owner: 'Mrs. Ibrahim',
    reviewDate: '22 Jan 2027',
    status: 'In progress',
    statusClass: 'in-progress',
  },
]

function ImprovementHeader() {
  return (
    <div className="improvement-header">
      <div>
        <p className="breadcrumb">
          REPORTS / SCHOOL IMPROVEMENT
        </p>

        <h1>School improvement</h1>

        <p className="page-description">
          Track what needs attention, who owns the next step and what changed.
        </p>
      </div>

      <button className="create-action-button" type="button">
        <Plus size={16} />
        Create action
      </button>
    </div>
  )
}

function ImprovementTabs() {
  return (
    <div className="improvement-tabs">
      <button className="improvement-tab active" type="button">
        Action tracker
      </button>

      <button className="improvement-tab" type="button">
        Review calendar
      </button>
    </div>
  )
}

function ImprovementNotice() {
  return (
    <section className="improvement-notice">
      <BarChart3 size={19} />

      <div>
        <h3>From observation to review</h3>

        <p>
          Use evidence to agree a next step, assign an owner and review the outcome.
        </p>
      </div>
    </section>
  )
}

function FilterBar() {
  return (
    <div className="improvement-filters">
      <div className="improvement-search">
        <Search size={16} />

        <input
          type="text"
          placeholder="Search by case or action"
          aria-label="Search by case or action"
        />
      </div>

      <button className="filter-button" type="button">
        All focus areas
        <ChevronDown size={15} />
      </button>

      <button className="filter-button" type="button">
        All owners
        <ChevronDown size={15} />
      </button>

      <button className="filter-button" type="button">
        All statuses
        <ChevronDown size={15} />
      </button>
    </div>
  )
}

function ActionTracker() {
  return (
    <section className="action-tracker-card">
      <div className="tracker-heading">
        <h2>Improvement action tracker</h2>

        <p>
          Example view as of 12 Jan 2027 · Restricted cases are visible only
          to authorised staff.
        </p>
      </div>

      <div className="tracker-table-wrapper">
        <table className="tracker-table">
          <thead>
            <tr>
              <th>Case / action</th>
              <th>Focus area</th>
              <th>Owner</th>
              <th>Review date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {improvementActions.map((item) => (
              <tr key={item.id}>
                <td className="case-name">
                  {item.id} · {item.title}
                </td>

                <td>{item.focusArea}</td>

                <td>{item.owner}</td>

                <td>{item.reviewDate}</td>

                <td>
                  <span className={`status-badge ${item.statusClass}`}>
                    {item.status}
                  </span>
                </td>

                <td>
                  <button className="view-action-button" type="button">
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function LatestReviewedResult() {
  return (
    <section className="latest-result-card">
      <div className="result-heading">
        <div className="result-check-icon">
          <Check size={17} />
        </div>

        <div className="result-title">
          <h2>Latest reviewed result</h2>
          <p>AT-024 · JSS 2A</p>
        </div>

        <button className="outcome-button" type="button">
          <ChevronRight size={16} />
          View attendance outcome
        </button>
      </div>

      <p className="result-description">
        Absences fell from 3 of 10 school days before contact to 0 of 5 after
        return. The review windows differ in length; the class teacher will
        keep monitoring.
      </p>
    </section>
  )
}

function SchoolImprovementPage() {
  return (
    <div className="school-improvement-page">
      <ImprovementHeader />

      <ImprovementTabs />

      <ImprovementNotice />

      <FilterBar />

      <ActionTracker />

      <LatestReviewedResult />
    </div>
  )
}

export default SchoolImprovementPage
