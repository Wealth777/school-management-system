
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import DashboardLayout from './layouts/DashboardLayout'
import DashboardPage from './features/dashboard/pages/DashboardPage'
import SchoolImprovementPage from './features/school-improvement/pages/SchoolImprovementPage'

import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardPage />} />

          <Route
            path="/reports/school-improvement"
            element={<SchoolImprovementPage />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
