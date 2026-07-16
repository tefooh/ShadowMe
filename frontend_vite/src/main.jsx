import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import App from './pages/App'
import Flashcards from './pages/Flashcards'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Settings from './pages/Settings'
import Pricing from './pages/Pricing'
import { auth } from './lib/firebase'
import './index.css'

const ProtectedRoute = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      setUser(u)
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-slate-950">
      <div className="animate-spin h-12 w-12 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  )

  if (!user) return <Navigate to="/auth" replace />
  return children
}

const router = createBrowserRouter([
  { path: '/', element: <App /> },
  { path: '/index.html', element: <Navigate to="/" replace /> },
  { path: '/flashcards', element: <ProtectedRoute><Flashcards /></ProtectedRoute> },
  { path: '/auth', element: <Auth /> },
  { path: '/pricing', element: <Pricing /> },
  { path: '/onboarding', element: <ProtectedRoute><Onboarding /></ProtectedRoute> },
  { path: '/settings', element: <ProtectedRoute><Settings /></ProtectedRoute> },
  { path: '*', element: <Navigate to="/" replace /> },
], {
  future: {
    v7_startTransition: true,
    v7_relativeSplatPath: true,
    v7_fetcherPersist: true,
    v7_normalizeFormMethod: true,
    v7_partialHydration: true,
    v7_skipActionErrorRevalidation: true,
  }
})

console.log("Router future flags:", router.future)

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} future={{ v7_startTransition: true }} />
  </React.StrictMode>
)
