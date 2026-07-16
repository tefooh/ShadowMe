import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '../components/Navbar'
import { auth, getFirebaseToken, logout } from '../lib/firebase'
import { getFriendlyErrorMessage } from '../lib/utils'
import axios from 'axios'

const API_BASE = 'http://127.0.0.1:8000'

export default function Settings() {
    const [user, setUser] = useState(auth.currentUser)
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [editingName, setEditingName] = useState(false)
    const [newName, setNewName] = useState('')

    // Feedback/Settings states
    const [settings, setSettings] = useState({
        voiceFeedback: true,
        reminders: false,
        speed: '1.0x',
        sensitivity: 70
    })

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(async (u) => {
            setUser(u)
            if (u) {
                fetchProfile(u)
            } else {
                setLoading(false)
            }
        })
        return () => unsubscribe()
    }, [])

    const fetchProfile = async (u) => {
        try {
            const token = await u.getIdToken()
            const { data } = await axios.get(`${API_BASE}/users/profile`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            setProfile(data)
            setNewName(data.displayName || '')
            if (data.settings) {
                setSettings({
                    voiceFeedback: data.settings.voiceFeedback ?? true,
                    reminders: data.settings.reminders ?? false,
                    speed: data.settings.speed ?? '1.0x',
                    sensitivity: data.settings.sensitivity ?? 70
                })
            }
        } catch (e) {
            console.error('Failed to fetch profile:', e)
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        setSaving(true)
        try {
            const token = await getFirebaseToken()
            const payload = {
                displayName: newName,
                photoURL: profile.photoURL,
                email: profile.email,
                settings: {
                    ...profile.settings,
                    ...settings
                }
            }
            await axios.post(`${API_BASE}/users/profile`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            })
            setProfile(prev => ({ ...prev, displayName: newName, settings: { ...prev.settings, ...settings } }))
            setEditingName(false)
            alert('Settings saved successfully!')
        } catch (e) {
            alert('Failed to save settings: ' + (e.response?.data?.detail || e.message))
        } finally {
            setSaving(false)
        }
    }

    const handleLogout = async () => {
        await logout()
        window.location.href = '/'
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
                <div className="animate-spin h-12 w-12 border-4 border-indigo-500 border-t-transparent rounded-full" />
            </div>
        )
    }

    if (!user) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
                <h1 className="text-2xl font-black mb-4 dark:text-white">Authentication Required</h1>
                <p className="text-slate-500 mb-8">Please sign in to access your settings.</p>
                <a href="/auth" className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-8 py-4 rounded-full font-black">Sign In</a>
            </div>
        )
    }

    // Default icon fallback logic
    const getDefaultIcon = () => {
        const gender = profile?.settings?.gender || 'Other'
        if (gender === 'Male') return "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"
        if (gender === 'Female') return "https://api.dicebear.com/7.x/avataaars/svg?seed=Anya"
        return "https://api.dicebear.com/7.x/avataaars/svg?seed=ShadowMe"
    }

    const avatarUrl = profile?.photoURL || getDefaultIcon()

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex overflow-hidden">
            <aside className="w-80 flex-shrink-0 border-r border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900 flex flex-col p-8 overflow-y-auto">
                <div className="flex items-center gap-3 mb-12">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
                    </div>
                    <div>
                        <div className="font-black text-xl tracking-tight dark:text-white leading-tight">ShadowMe</div>
                        <div className="text-[10px] font-black text-slate-400 tracking-[0.2em] uppercase">AI Language Tutor</div>
                    </div>
                </div>

                <nav className="flex flex-col gap-2">
                    <a href="/" className="sidebar-link"><span className="text-lg">🏠</span> Home</a>
                    <a href="/flashcards" className="sidebar-link"><span className="text-lg">📚</span> Library</a>
                </nav>

                <div className="h-px bg-slate-100 dark:bg-white/5 my-8"></div>

                <nav className="flex flex-col gap-2">
                    <a href="/settings" className="sidebar-link active"><span className="text-lg">⚙️</span> Settings</a>
                </nav>

                <div className="mt-auto">
                    <button onClick={handleLogout} className="flex items-center gap-3 px-6 py-4 text-red-500 font-bold hover:bg-red-50 dark:hover:bg-red-500/10 rounded-2xl transition-all w-full">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                        Logout
                    </button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col overflow-y-auto custom-scrollbar p-16 bg-[#F8FAFC] dark:bg-slate-950">
                <div className="max-w-6xl mx-auto w-full">
                    <section className="bg-white dark:bg-slate-900 rounded-[48px] p-12 border border-slate-100 dark:border-white/5 shadow-2xl shadow-slate-900/5 mb-12 flex items-center justify-between">
                        <div className="flex items-center gap-10">
                            <div className="relative">
                                <div className="w-32 h-32 rounded-full overflow-hidden ring-8 ring-indigo-50 dark:ring-indigo-500/10 shadow-inner bg-slate-100">
                                    <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                                </div>
                            </div>
                            <div>
                                {editingName ? (
                                    <div className="flex items-center gap-4">
                                        <input
                                            type="text"
                                            value={newName}
                                            onChange={(e) => setNewName(e.target.value)}
                                            className="text-4xl font-black bg-transparent border-b-4 border-indigo-500 outline-none dark:text-white max-w-sm"
                                            autoFocus
                                        />
                                        <button onClick={() => setEditingName(false)} className="text-xs font-black text-slate-400 uppercase tracking-widest">Cancel</button>
                                    </div>
                                ) : (
                                    <h1 className="text-5xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
                                        {profile?.displayName || "Guest User"}
                                    </h1>
                                )}
                                <p className="text-slate-500 font-medium text-lg mb-6">
                                    {profile?.settings?.onboarding_data?.reason || "Language Enthusiast"}
                                </p>
                                <div className="flex gap-3">
                                    <span className="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest">
                                        {profile?.settings?.onboarding_data?.accent || "US"} Accent
                                    </span>
                                    <span className="bg-slate-100 dark:bg-white/5 text-slate-500 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest">
                                        {profile?.settings?.level || "A2"} Level
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setEditingName(!editingName)}
                            className="bg-slate-100 dark:bg-white/5 text-slate-900 dark:text-white px-8 py-3 rounded-full font-black text-sm hover:bg-slate-200 transition-all border border-transparent hover:border-slate-200"
                        >
                            {editingName ? "Editing..." : "Update Name"}
                        </button>
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
                        <section className="settings-section">
                            <div className="flex items-center gap-4 mb-10">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Account Info</h3>
                            </div>

                            <div className="space-y-8">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Email Address</label>
                                    <input type="email" value={profile?.email || ""} className="input-pro opacity-60" readOnly />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">User UID</label>
                                    <input type="text" value={profile?.uid || user.uid} className="input-pro opacity-40 text-xs" readOnly />
                                </div>
                                <div className="pt-4">
                                    <div className="p-6 bg-slate-50 dark:bg-white/5 rounded-3xl">
                                        <div className="font-bold text-slate-900 dark:text-white mb-1">Joined Date</div>
                                        <div className="text-xs text-slate-500 font-medium">
                                            {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "Present"}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="settings-section">
                            <div className="flex items-center gap-4 mb-10">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9l-.707.707M12 11h0" /></svg>
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">App Preferences</h3>
                            </div>

                            <div className="space-y-10">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="font-bold text-slate-900 dark:text-white">Voice Corrections</div>
                                        <div className="text-xs text-slate-500 font-medium">Hear real-time audio guidance</div>
                                    </div>
                                    <button
                                        onClick={() => setSettings({ ...settings, voiceFeedback: !settings.voiceFeedback })}
                                        className={`toggle-switch ${settings.voiceFeedback ? 'on' : 'off'}`}
                                    >
                                        <span className={`toggle-dot ${settings.voiceFeedback ? 'on' : 'off'}`}></span>
                                    </button>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="font-bold text-slate-900 dark:text-white">Daily Reminders</div>
                                        <div className="text-xs text-slate-500 font-medium">Push notifications for habits</div>
                                    </div>
                                    <button
                                        onClick={() => setSettings({ ...settings, reminders: !settings.reminders })}
                                        className={`toggle-switch ${settings.reminders ? 'on' : 'off'}`}
                                    >
                                        <span className={`toggle-dot ${settings.reminders ? 'on' : 'off'}`}></span>
                                    </button>
                                </div>

                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 block">TTS Audio Speed</label>
                                    <div className="flex p-1 bg-slate-100 dark:bg-white/5 rounded-2xl">
                                        {['0.75x', '1.0x', '1.25x'].map(s => (
                                            <button
                                                key={s}
                                                onClick={() => setSettings({ ...settings, speed: s })}
                                                className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${settings.speed === s ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-6">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mic Gain</label>
                                        <span className="text-[10px] font-black text-indigo-500 uppercase">{settings.sensitivity > 80 ? 'High' : settings.sensitivity > 40 ? 'Medium' : 'Low'}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0" max="100"
                                        value={settings.sensitivity}
                                        onChange={(e) => setSettings({ ...settings, sensitivity: parseInt(e.target.value) })}
                                        className="slider-pro"
                                    />
                                </div>
                            </div>
                        </section>
                    </div>

                    <footer className="flex justify-end items-center gap-8 border-t border-slate-100 dark:border-white/5 pt-12">
                        <button
                            onClick={() => window.location.reload()}
                            className="text-slate-400 font-black uppercase tracking-widest text-[10px] hover:text-slate-600 transition-colors"
                        >
                            Reset
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-12 py-6 rounded-[32px] font-black hover:scale-105 transition-all shadow-2xl flex items-center gap-3 disabled:opacity-50"
                        >
                            {saving && <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                            Save All Changes
                        </button>
                    </footer>
                </div>
            </main>
        </div>
    )
}
