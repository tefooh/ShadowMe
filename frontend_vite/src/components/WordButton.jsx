import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function WordButton({ token, onClick, loading, saved, status, userAudioBlob }) {
    const [showMenu, setShowMenu] = useState(false)
    const [menuPos, setMenuPos] = useState({ x: 0, y: 0 })
    const [isLoading, setIsLoading] = useState(false)

    let colorClass = 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'

    if (status === 'correct') colorClass = 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    else if (status === 'wrong') colorClass = 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    else if (status === 'missing') colorClass = 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    else if (saved) colorClass = 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'

    const handleClick = (e) => {
        e.stopPropagation()
        const rect = e.currentTarget.getBoundingClientRect()
        setMenuPos({ x: rect.left, y: rect.bottom + window.scrollY + 5 })
        setShowMenu(!showMenu)
    }

    // Close menu when clicking outside
    useEffect(() => {
        const closeMenu = () => setShowMenu(false)
        if (showMenu) window.addEventListener('click', closeMenu)
        return () => window.removeEventListener('click', closeMenu)
    }, [showMenu])

    const handleOption = async (action) => {
        setIsLoading(true)
        try {
            await onClick(token, action, userAudioBlob)
        } catch (error) {
            console.error('Word action failed:', error)
        } finally {
            setIsLoading(false)
            setShowMenu(false)
        }
    }

    return (
        <>
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`word-chip mr-1.5 mb-2 ${colorClass} relative`}
                onClick={handleClick}
                disabled={loading || isLoading}
            >
                {(loading || isLoading) ? (
                    <span className="inline-flex items-center gap-2 opacity-70">
                        <span className="h-3 w-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    </span>
                ) : (
                    token.word
                )}
            </motion.button>

            <AnimatePresence>
                {showMenu && (
                    <motion.div
                        initial={{ opacity: 0, y: -5, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -5, scale: 0.95 }}
                        style={{ position: 'absolute', left: menuPos.x, top: menuPos.y, zIndex: 50 }}
                        className="bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 p-1 flex flex-col min-w-[160px]"
                        onClick={e => e.stopPropagation()}
                    >
                        <button
                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg transition-colors text-left disabled:opacity-50"
                            onClick={() => handleOption('hear')}
                            disabled={isLoading}
                        >
                            <span className="text-indigo-500">🔊</span> Hear Word
                        </button>
                        <button
                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg transition-colors text-left disabled:opacity-50"
                            onClick={() => handleOption('save')}
                            disabled={isLoading}
                        >
                            <span className="text-indigo-500">💾</span> Save to Flashcard
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}
