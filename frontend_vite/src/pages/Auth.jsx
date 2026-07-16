import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } from '../lib/firebase'
import { getFriendlyErrorMessage } from '../lib/utils'

export default function Auth() {
  const navigate = useNavigate()
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  const handleAuth = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setLoading(true)

    try {
      if (isSignUp) {
        if (!displayName) {
          setError("Please tell us your name so we can personalize your experience!")
          setLoading(false)
          return
        }
        await signUpWithEmail(email, password, displayName)
      } else {
        await signInWithEmail(email, password)
      }
      navigate('/')
    } catch (e) {
      console.error(e)
      setError(getFriendlyErrorMessage(e.code))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setLoading(true)
    try {
      await signInWithGoogle()
      navigate('/')
    } catch (e) {
      console.error(e)
      setError(getFriendlyErrorMessage(e.code))
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!email) {
      setError("Please enter your email address first so we can send you a reset link.")
      return
    }
    setError('')
    try {
      await resetPassword(email)
      setSuccessMsg("Check your inbox! We've sent you a link to reset your password.")
    } catch (e) {
      setError(getFriendlyErrorMessage(e.code))
    }
  }

  return (
    <div className="auth-bg-split">
      {/* Left Sidebar */}
      <div className="auth-sidebar">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl"></div>

        <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 flex items-center justify-center mb-12 shadow-2xl">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
          </div>

          <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-6 tracking-tight leading-tight">
            {isSignUp ? "Join the community of fluent speakers." : "Master the flow of natural speech."}
          </h2>
          <p className="text-slate-500 font-medium text-lg mb-20 leading-relaxed">
            AI-powered pronunciation shadowing using real-world content you love.
          </p>

          <div className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">
            Intelligent Pronunciation Engine
          </div>
        </div>
      </div>

      {/* Right Form */}
      <div className="auth-form-container">
        <div className="w-full max-w-[400px]">
          <header className="mb-12">
            <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">
              {isSignUp ? 'Create Account' : 'Sign In'}
            </h1>
            <p className="text-slate-500 font-medium">
              {isSignUp ? 'Start your journey to fluency today.' : 'Enter your credentials to access your studio.'}
            </p>
          </header>

          <form onSubmit={handleAuth}>
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 p-4 rounded-2xl text-sm font-bold mb-6 flex items-center gap-3"
                >
                  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {error}
                </motion.div>
              )}

              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/30 text-green-600 dark:text-green-400 p-4 rounded-2xl text-sm font-bold mb-6 flex items-center gap-3"
                >
                  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {successMsg}
                </motion.div>
              )}
            </AnimatePresence>

            {isSignUp && (
              <div className="auth-input-group">
                <label className="auth-label">Full Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  className="auth-input-pro"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  disabled={loading}
                />
              </div>
            )}

            <div className="auth-input-group">
              <label className="auth-label">Email Address</label>
              <input
                type="email"
                placeholder="name@example.com"
                className="auth-input-pro"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="auth-input-group">
              <label className="auth-label">
                Password
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-indigo-600 hover:text-indigo-700 transition-colors"
                  >
                    FORGOT?
                  </button>
                )}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="auth-input-pro w-full pr-10"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 p-3"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L5.136 5.136m13.727 13.727L14.122 14.122m0 0a3 3 0 00-4.243-4.243m4.243 4.243L19 19m-4.757-4.757l4.757 4.757M21 12a9 9 0 01-1.563 3.029m-5.858-9.08a9.96 9.96 0 011.563-3.029C16.268 2.943 12.478 0 8 0 3.522 0-.268 2.943-1.543 7" /></svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 mb-10">
              <input type="checkbox" id="stay" className="w-5 h-5 rounded border-slate-200 text-indigo-600 focus:ring-indigo-500" />
              <label htmlFor="stay" className="text-sm font-medium text-slate-500 select-none">Stay signed in for 30 days</label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-5 rounded-full font-black text-sm hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-slate-900/10 mb-8 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {loading && <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
              {isSignUp ? 'Create Account' : 'Sign In'}
            </button>

            <div className="auth-divider">
              <span>OR CONTINUE WITH</span>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white py-4 rounded-full font-bold text-sm flex items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-white/10 transition-all mb-12 disabled:opacity-50"
            >
              <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
              Google Account
            </button>

            <p className="text-center text-sm font-medium text-slate-500">
              {isSignUp ? "Already have an account?" : "New to ShadowMe?"}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp)
                  setError('')
                  setSuccessMsg('')
                }}
                className="text-slate-900 dark:text-white font-black hover:underline transition-all"
              >
                {isSignUp ? 'Sign In' : 'Create free account'}
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
