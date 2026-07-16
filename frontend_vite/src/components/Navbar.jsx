import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { auth } from '../lib/firebase'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const activeTab = window.location.pathname === '/flashcards' ? 'Flashcards' : (window.location.pathname === '/settings' ? 'Settings' : 'Shadowing')

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      setUser(u)
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className={`fixed top-0 left-0 w-full z-[100] transition-all duration-500 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-white/5 h-20 flex items-center`}>
      <div className="max-w-[1600px] w-full mx-auto px-12 flex items-center justify-between">
        <div className="flex items-center gap-12">
          <a href="/" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <span className="font-bold text-lg dark:text-white tracking-tight">ShadowMe</span>
          </a>

          <nav className="hidden lg:flex items-center gap-10">
            {['Discover', 'Shadowing', 'Flashcards', 'Pricing', 'Progress'].map((item) => (
              <a
                key={item}
                href={item === 'Flashcards' ? '/flashcards' : (item === 'Pricing' ? '/pricing' : '/')}
                className={`text-sm font-black transition-all ${activeTab === item ? 'text-slate-900 dark:text-white border-b-2 border-slate-900 dark:border-white pb-1' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'} ${!user && (item === 'Flashcards' || item === 'Progress') ? 'opacity-30 pointer-events-none' : ''}`}
              >
                {item}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-8 flex-1 justify-end">
          {user && (
            <a href="/pricing" className="hidden xl:flex items-center gap-2 bg-indigo-50 dark:bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-100 dark:border-indigo-500/20 group hover:scale-105 transition-all">
              <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Balance:</span>
              <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">420</span>
              <div className="w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold group-hover:rotate-12 transition-transform">+</div>
            </a>
          )}
          <div className="relative group hidden md:block">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search expressions..."
              className="search-input-pro pl-11"
              disabled={!user}
            />
          </div>

          <div className="flex items-center gap-4">
            {loading ? (
              <div className="w-10 h-10 rounded-full bg-slate-100 animate-pulse" />
            ) : user ? (
              <>
                <button className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-2.5 rounded-full text-xs font-black shadow-xl shadow-slate-900/10 hover:scale-105 transition-all">
                  Export to Anki
                </button>
                <a href="/settings" className="w-10 h-10 rounded-full bg-slate-100 dark:bg-indigo-500/20 overflow-hidden cursor-pointer hover:ring-2 ring-indigo-500 transition-all">
                  <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || 'User'}&background=6366f1&color=fff`} alt="User" />
                </a>
              </>
            ) : (
              <a href="/auth" className="btn-primary !px-8 !py-2.5 text-xs font-black">
                Sign In
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
