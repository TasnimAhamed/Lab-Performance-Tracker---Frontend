import { Route, Routes } from 'react-router-dom'
import AdminLayout from './layout/AdminLayout'
import AuthLayout from './layout/AuthLayout'
import MaintanceLayout from './layout/MaintanceLayout'
import UserLayout from './layout/UserLayout'
import NotHuman from './pages/NotHuman'
import ProfilePage from './pages/ProfilePage'
import ProtectedRoute from './utilities/ProtectedRoutes'

const App = () => {
  return (

    <Routes>

      <Route path='/' element={<AuthLayout />} />
      <Route path='/nothuman' element={<NotHuman />} />

      <Route element={<ProtectedRoute allowedRoles={['Teacher', 'Student', 'Maintance']} />}>
        <Route path='/profile' element={<ProfilePage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['Teacher']} />}>
        <Route path='/teacher' element={<AdminLayout />} />
        <Route path='/teacher/section/:sectionId' element={<AdminLayout />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={['Student']} />}>
        <Route path='/student' element={<UserLayout />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={['Maintance']} />}>
        <Route path='/maintance' element={<MaintanceLayout />} />
      </Route>
      <Route path='*' element={<AuthLayout />} />
    </Routes>
  )
}

export default App