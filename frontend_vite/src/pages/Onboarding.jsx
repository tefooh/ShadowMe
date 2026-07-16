import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { motion, AnimatePresence } from 'framer-motion'
import { auth, getFirebaseToken, createUserProfile } from '../lib/firebase'
import axios from 'axios'

const API_BASE = 'http://127.0.0.1:8000'

export default function Onboarding() {
    const navigate = useNavigate()
    const [step, setStep] = useState(1)
    const [loading, setLoading] = useState(false)
    const [user, setUser] = useState(null)

    const [formData, setFormData] = useState({
        // Screen 1: Personal
        reason: '',
        confidence: '',
        habit: '',
        // Screen 2: Preference
        time_preference: '',
        session_length: '',
        // Screen 3: System
        level: 'A2',
        accent: 'US',
        feedback_detail: 'Balanced',
        save_recordings: true,
        auto_save_flashcards: false,
        gender: 'Not Specified'
    })

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((u) => {
            if (u) {
                setUser(u)
            } else {
                navigate('/auth')
            }
        })
        return () => unsubscribe()
    }, [navigate])

    const reasons = [
        "I want to sound more natural",
        "I want to speak with confidence",
        "I want to understand native speakers",
        "I’m preparing for an exam",
        "I’m just exploring"
    ]

    const confidenceLevels = [
        "Not confident yet",
        "It’s okay, but needs improvement",
        "I’m confident, just polishing"
    ]

    const habits = [
        "Watching videos",
        "Reading or text practice",
        "Speaking out loud",
        "A mix of everything"
    ]

    const times = ["Morning", "Evening", "Anytime"]
    const lengths = ["5–10 minutes", "10–20 minutes", "20+ minutes"]
    const accents = [
        { id: 'US', label: 'American (US)' },
        { id: 'UK', label: 'British (UK)' },
        { id: 'AU', label: 'Australian (AU)' }
    ]

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const token = await getFirebaseToken()

            // Generate a random guest name if needed
            let finalDisplayName = user.displayName
            if (!finalDisplayName) {
                const randomNum = Math.floor(1000 + Math.random() * 9000)
                finalDisplayName = `Guest_${randomNum}`
            }

            const payload = {
                email: user.email,
                displayName: finalDisplayName,
                photoURL: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(finalDisplayName)}&background=random&size=200`,
                settings: {
                    onboarding_completed: true,
                    onboarding_data: formData,
                    level: formData.level,
                    accent: formData.accent,
                    feedback_detail: formData.feedback_detail,
                    save_recordings: formData.save_recordings,
                    auto_save_flashcards: formData.auto_save_flashcards,
                    gender: formData.gender
                }
            }

            await axios.post(`${API_BASE}/users/profile`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            })

            // Mark in localStorage that onboarding is done for this browser too
            localStorage.setItem(`onboarding_done_${user.uid}`, 'true')

            navigate('/')
        } catch (e) {
            console.error(e)
            alert('Failed to save profile: ' + (e?.response?.data?.detail || e.message))
        } finally {
            setLoading(false)
        }
    }

    const nextStep = () => setStep(s => s + 1)
    const prevStep = () => setStep(s => s - 1)

    const StepIndicator = () => (
        <div className="flex gap-2 justify-center mb-12">
            {[1, 2, 3].map(i => (
                <div
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-500 ${step === i ? 'w-12 bg-slate-900 dark:bg-white' : 'w-3 bg-slate-200 dark:bg-white/10'}`}
                />
            ))}
        </div>
    )

    return (
        <div className="min-h-screen bg-white dark:bg-slate-950">
            <Navbar />
            <main className="max-w-4xl mx-auto px-6 pt-24 pb-32">
                <StepIndicator />

                <AnimatePresence mode="wait">
                    {step === 1 && (
                        <motion.div
                            key="step1"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-12"
                        >
                            <header className="text-center max-w-xl mx-auto">
                                <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">Let's start with the basics.</h1>
                                <p className="text-slate-500 font-medium text-lg">Help us understand your journey so we can personalize ShadowMe for you.</p>
                            </header>

                            <div className="space-y-12">
                                <section>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 block text-center">What brings you here today?</label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {reasons.map(r => (
                                            <button
                                                key={r}
                                                onClick={() => setFormData({ ...formData, reason: r })}
                                                className={`p-6 rounded-3xl border-2 text-left font-bold transition-all ${formData.reason === r ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 dark:text-slate-300'}`}
                                            >
                                                {r}
                                            </button>
                                        ))}
                                    </div>
                                </section>

                                <section>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 block text-center">How do you feel about your English?</label>
                                    <div className="grid grid-cols-1 gap-3">
                                        {confidenceLevels.map(c => (
                                            <button
                                                key={c}
                                                onClick={() => setFormData({ ...formData, confidence: c })}
                                                className={`p-6 rounded-3xl border-2 text-center font-bold transition-all ${formData.confidence === c ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 dark:text-slate-300'}`}
                                            >
                                                {c}
                                            </button>
                                        ))}
                                    </div>
                                </section>

                                <section>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 block text-center">How do you usually practice English?</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {habits.map(h => (
                                            <button
                                                key={h}
                                                onClick={() => setFormData({ ...formData, habit: h })}
                                                className={`p-6 h-full flex items-center justify-center rounded-3xl border-2 text-center text-sm font-bold transition-all ${formData.habit === h ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 dark:text-slate-300'}`}
                                            >
                                                {h}
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            </div>

                            <div className="flex justify-center pt-8">
                                <button
                                    onClick={nextStep}
                                    disabled={!formData.reason || !formData.confidence || !formData.habit}
                                    className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-16 py-5 rounded-full font-black disabled:opacity-20 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-slate-900/10"
                                >
                                    Continue
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {step === 2 && (
                        <motion.div
                            key="step2"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-12"
                        >
                            <header className="text-center max-w-xl mx-auto">
                                <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">Your daily rhythm.</h1>
                                <p className="text-slate-500 font-medium text-lg">We'll help you find the best time to practice based on your schedule.</p>
                            </header>

                            <div className="space-y-12">
                                <section>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 block text-center">When do you prefer to practice?</label>
                                    <div className="grid grid-cols-3 gap-6">
                                        {times.map(t => (
                                            <button
                                                key={t}
                                                onClick={() => setFormData({ ...formData, time_preference: t })}
                                                className={`p-8 rounded-[40px] border-2 flex flex-col items-center gap-4 font-bold transition-all ${formData.time_preference === t ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 scale-105 shadow-xl shadow-indigo-500/10' : 'border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 dark:text-slate-300'}`}
                                            >
                                                <span className="text-3xl">
                                                    {t === 'Morning' ? '🌅' : t === 'Evening' ? '🌙' : '⏰'}
                                                </span>
                                                {t}
                                            </button>
                                        ))}
                                    </div>
                                </section>

                                <section>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 block text-center">How much time can you give per session?</label>
                                    <div className="flex flex-col gap-3">
                                        {lengths.map(l => (
                                            <button
                                                key={l}
                                                onClick={() => setFormData({ ...formData, session_length: l })}
                                                className={`p-6 rounded-3xl border-2 text-center font-bold transition-all ${formData.session_length === l ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-lg shadow-indigo-500/10' : 'border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 dark:text-slate-300'}`}
                                            >
                                                {l}
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            </div>

                            <div className="flex items-center justify-between pt-8">
                                <button onClick={prevStep} className="text-slate-400 font-black uppercase tracking-widest text-xs hover:text-slate-900 dark:hover:text-white transition-colors">Back</button>
                                <button
                                    onClick={nextStep}
                                    disabled={!formData.time_preference || !formData.session_length}
                                    className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-16 py-5 rounded-full font-black disabled:opacity-20 transition-all hover:scale-105"
                                >
                                    Almost there
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {step === 3 && (
                        <motion.div
                            key="step3"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-12"
                        >
                            <header className="text-center max-w-xl mx-auto">
                                <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">System configuration.</h1>
                                <p className="text-slate-500 font-medium text-lg">Finalize your technical preferences for AI feedback and storage.</p>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">English Level</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(lvl => (
                                            <button
                                                key={lvl}
                                                onClick={() => setFormData({ ...formData, level: lvl })}
                                                className={`py-3 rounded-2xl border-2 font-black transition-all ${formData.level === lvl ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 dark:text-slate-300'}`}
                                            >
                                                {lvl}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">Preferred Accent</label>
                                    <div className="flex flex-col gap-2">
                                        {accents.map(a => (
                                            <button
                                                key={a.id}
                                                onClick={() => setFormData({ ...formData, accent: a.id })}
                                                className={`py-3 px-6 rounded-2xl border-2 font-bold text-left transition-all ${formData.accent === a.id ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 dark:text-slate-300'}`}
                                            >
                                                {a.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">Feedback Style</label>
                                    <div className="flex p-1 bg-slate-100 dark:bg-white/5 rounded-2xl">
                                        {['Gentle', 'Balanced', 'Strict'].map(f => (
                                            <button
                                                key={f}
                                                onClick={() => setFormData({ ...formData, feedback_detail: f })}
                                                className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${formData.feedback_detail === f ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                                            >
                                                {f}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">Gender Identity (for avatar)</label>
                                    <div className="flex p-1 bg-slate-100 dark:bg-white/5 rounded-2xl">
                                        {['Male', 'Female', 'Other'].map(g => (
                                            <button
                                                key={g}
                                                onClick={() => setFormData({ ...formData, gender: g })}
                                                className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${formData.gender === g ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                                            >
                                                {g}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="md:col-span-2 space-y-4 pt-6 border-t border-slate-100 dark:border-white/10">
                                    <div className="flex items-center justify-between p-6 rounded-[32px] bg-slate-50 dark:bg-white/5">
                                        <div>
                                            <div className="font-bold dark:text-white">Save Voice Recordings</div>
                                            <div className="text-xs text-slate-500">Enable this to review your progress over time.</div>
                                        </div>
                                        <button
                                            onClick={() => setFormData({ ...formData, save_recordings: !formData.save_recordings })}
                                            className={`w-14 h-8 rounded-full transition-all relative ${formData.save_recordings ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-white/10'}`}
                                        >
                                            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${formData.save_recordings ? 'right-1' : 'left-1'}`} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-6 rounded-[32px] bg-slate-50 dark:bg-white/5">
                                        <div>
                                            <div className="font-bold dark:text-white">Auto-save Flashcards</div>
                                            <div className="text-xs text-slate-500">Automatically save new words to your deck.</div>
                                        </div>
                                        <button
                                            onClick={() => setFormData({ ...formData, auto_save_flashcards: !formData.auto_save_flashcards })}
                                            className={`w-14 h-8 rounded-full transition-all relative ${formData.auto_save_flashcards ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-white/10'}`}
                                        >
                                            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${formData.auto_save_flashcards ? 'right-1' : 'left-1'}`} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-8">
                                <button onClick={prevStep} className="text-slate-400 font-black uppercase tracking-widest text-xs hover:text-slate-900 dark:hover:text-white transition-colors">Back</button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className="bg-indigo-600 text-white px-20 py-6 rounded-[32px] font-black transition-all hover:scale-105 shadow-2xl shadow-indigo-600/20 flex items-center gap-3"
                                >
                                    {loading && <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                                    Complete Setup
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    )
}
