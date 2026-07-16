import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '../components/Navbar'
import { getFirebaseToken, auth } from '../lib/firebase'

const API_BASE = 'http://127.0.0.1:8000'

// Helper function to get auth headers
async function getAuthHeaders() {
  const token = await getFirebaseToken()
  return {
    Authorization: token ? `Bearer ${token}` : 'Bearer mock_token'
  }
}

export default function Flashcards() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('All Expressions')

  const load = async () => {
    setLoading(true)
    try {
      const headers = await getAuthHeaders()
      const user = auth?.currentUser
      const uid = user?.uid || 'mock_user_id'
      const { data } = await axios.get(`${API_BASE}/flashcards?uid=${uid}`, { headers })
      setItems(data)
    } catch (err) {
      console.error('Failed to load flashcards:', err)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const deleteItem = async (id) => {
    try {
      const headers = await getAuthHeaders()
      await axios.delete(`${API_BASE}/flashcards/${id}`, { headers })
      setItems(prev => prev.filter(it => it.id !== id))
    } catch (err) {
      console.error('Failed to delete flashcard:', err)
    }
  }

  const exportAnki = async () => {
    try {
      const headers = await getAuthHeaders()
      const res = await fetch(`${API_BASE}/export/anki`, { headers })
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'shadowme.txt'
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Failed to export:', err)
    }
  }

  const filters = ['All Expressions', 'Recently Added', 'Difficult', 'Mastered']

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 pt-32 pb-40">
      <Navbar />

      <main className="max-w-[1600px] mx-auto px-12">
        <header className="flex items-end justify-between mb-16">
          <div>
            <h1 className="text-6xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">Flashcards Library</h1>
            <p className="text-slate-500 font-medium text-lg">Manage and refine your saved vocabulary from active shadowing.</p>
          </div>

          <div className="flex items-center gap-4">
            <button className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 px-8 py-4 rounded-3xl font-bold flex items-center gap-3 hover:bg-slate-50 transition-all shadow-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" /></svg>
              Select
            </button>
            <button className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-10 py-4 rounded-3xl font-bold hover:scale-105 transition-all shadow-xl shadow-slate-900/10">
              Review Deck
            </button>
          </div>
        </header>

        <div className="flex items-center justify-between mb-12 border-b border-slate-100 dark:border-white/5 pb-8">
          <div className="flex gap-3">
            {filters.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`filter-chip ${filter === f ? 'active' : ''}`}
              >
                {f}
              </button>
            ))}
          </div>

          <button className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors">
            Sort by Date
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
          </button>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin h-12 w-12 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto mb-6"></div>
            <div className="text-xl font-bold dark:text-white">Loading your library...</div>
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 text-center glass-card">
            <h3 className="text-2xl font-bold mb-4">No cards found</h3>
            <p className="text-slate-500">Go to practice and save some words to see them here!</p>
          </div>
        ) : (
          <div className="flashcard-grid">
            {items.map((it) => (
              <motion.div
                key={it.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flashcard-card relative group"
              >
                <div className="lang-badge">
                  <span>English • Intermediate</span>
                </div>

                <div className="mb-6 flex items-start justify-between">
                  <div>
                    <h3 className="text-4xl font-black text-slate-900 dark:text-white mb-2 tracking-tight group-hover:text-indigo-600 transition-colors">
                      {it.word}
                    </h3>
                    <div className="flex items-center gap-2 text-slate-400 font-medium">
                      <span>/əˈfem(ə)rəl/</span>
                      <button
                        onClick={() => it.audio && new Audio(it.audio).play()}
                        className="hover:text-indigo-500 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M13.5 4.06c0-1.333-1.61-2-2.547-1.06l-4.5 4.5H4a2 2 0 00-2 2v5a2 2 0 002 2h2.453l4.5 4.5c.938.938 2.547.273 2.547-1.06V4.06zM15.28 10.22a.75.75 0 011.06 0l2.5 2.5-2.5 2.5a.75.75 0 11-1.06-1.06L16.44 13l-1.16-1.16a.75.75 0 010-1.06z" /></svg>
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => deleteItem(it.id)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-red-500 transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>

                <div className="mb-6">
                  <p className="text-lg font-bold text-slate-700 dark:text-slate-200 leading-snug">
                    {it.definition || "No definition available."}
                  </p>
                </div>

                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-auto">
                  {it.source || "General Vocabulary"}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-20 flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-12 text-slate-400">
          <div className="text-[10px] font-black uppercase tracking-widest">
            {items.length} Expressions Total
          </div>

          <div className="flex items-center gap-12 text-[10px] font-black uppercase tracking-[0.2em]">
            <button className="opacity-20 flex items-center gap-2">Previous</button>
            <button className="text-slate-900 dark:text-white flex items-center gap-2">Next Page <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg></button>
          </div>
        </div>
      </main>

      <div className="footer-floating-bar">
        <button className="flex items-center gap-3 px-6 py-2 rounded-full hover:bg-white/10 transition-colors">
          <span className="text-lg">+</span>
          <span className="text-[10px] font-black uppercase tracking-widest">New Expression</span>
        </button>
        <div className="w-px h-6 bg-slate-200 dark:bg-white/10 mx-2"></div>
        <button className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-8 py-3 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl shadow-slate-900/10">
          Sync with Anki
        </button>
      </div>
    </div>
  )
}
