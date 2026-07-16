import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function FeatureModal({ open, onClose, data, onSave }) {
    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[400]"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ y: 20, scale: 0.95, opacity: 0 }}
                        animate={{ y: 0, scale: 1, opacity: 1 }}
                        exit={{ y: 20, scale: 0.95, opacity: 0 }}
                        transition={{ duration: 0.4, type: "spring", damping: 25 }}
                        className="bg-white dark:bg-slate-900 rounded-[48px] w-full max-w-xl p-12 relative shadow-2xl overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Mesh background effect inside modal */}
                        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_50%_0%,#6366f1,transparent_70%)] pointer-events-none"></div>

                        <button
                            onClick={onClose}
                            className="absolute top-8 right-8 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400 hover:text-slate-600 transition-colors z-10"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
                            </svg>
                        </button>

                        <div className="relative z-10">
                            {!data ? (
                                <div className="py-20 text-center">
                                    <div className="animate-spin h-12 w-12 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto mb-6"></div>
                                    <div className="text-xl font-bold dark:text-white">Analyzing Word...</div>
                                </div>
                            ) : (
                                <>
                                    <div className="mb-12">
                                        <h2 className="text-6xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
                                            {data.word}
                                        </h2>
                                        <div className="flex items-center gap-3 text-slate-400 font-medium">
                                            <span className="text-lg">/əˈfem(ə)rəl/</span>
                                            <button className="hover:text-indigo-500 transition-colors">
                                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M13.5 4.06c0-1.333-1.61-2-2.547-1.06l-4.5 4.5H4a2 2 0 00-2 2v5a2 2 0 002 2h2.453l4.5 4.5c.938.938 2.547.273 2.547-1.06V4.06zM15.28 10.22a.75.75 0 011.06 0l2.5 2.5-2.5 2.5a.75.75 0 11-1.06-1.06L16.44 13l-1.16-1.16a.75.75 0 010-1.06z" /></svg>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-12">
                                        <div>
                                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Definition</div>
                                            <p className="text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                                                {data.definition}
                                            </p>
                                        </div>

                                        {data.example && (
                                            <div>
                                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Context</div>
                                                <div className="border-l-4 border-slate-100 dark:border-white/10 pl-6 py-1">
                                                    <p className="text-xl italic text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                                                        "{data.example.split(data.word).map((part, i) => (
                                                            <React.Fragment key={i}>
                                                                {part}
                                                                {i < data.example.split(data.word).length - 1 && <span className="text-slate-900 dark:text-white font-black">{data.word}</span>}
                                                            </React.Fragment>
                                                        ))}"
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-8">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-400">
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                                                </div>
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Haptic</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-400">
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                                                </div>
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Practice</span>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => onSave(data)}
                                            className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-6 rounded-[32px] font-black flex items-center justify-center gap-3 hover:scale-[1.02] transition-all shadow-xl shadow-slate-900/20"
                                        >
                                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" /></svg>
                                            Save to Flashcards
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
