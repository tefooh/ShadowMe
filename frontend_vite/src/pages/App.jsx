import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '../components/Navbar'
import ProgressBar from '../components/ProgressBar'
import RecordingVisualizer from '../components/RecordingVisualizer'
import WordButton from '../components/WordButton'
import SentenceCard from '../components/SentenceCard'
import FeatureModal from '../components/FeatureModal'
import { auth, signInWithEmail, signUpWithEmail, resetPassword } from '../lib/firebase'
import { getFriendlyErrorMessage, getYouTubeVideoId } from '../lib/utils'
import api from '../services/api'
import { API_BASE } from '../lib/config'










export default function App() {
    const navigate = useNavigate()
    const [tab, setTab] = useState('text')
    const [text, setText] = useState('I love learning English. This MVP will help me shadow native speakers!')
    const [youtubeUrl, setYoutubeUrl] = useState('')
    const [file, setFile] = useState(null)
    const [fileName, setFileName] = useState('')
    const [transcript, setTranscript] = useState(null)
    const [loading, setLoading] = useState(false)
    const [featureOpen, setFeatureOpen] = useState(false)
    const [featureData, setFeatureData] = useState(null)
    const [enhance, setEnhance] = useState(true)
    const [savingWord, setSavingWord] = useState({})
    const [savedWord, setSavedWord] = useState({})
    const [showAuth, setShowAuth] = useState(false)
    const [focusedIndex, setFocusedIndex] = useState(null)
    const [focusedResult, setFocusedResult] = useState(null)
    const [user, setUser] = useState(null)
    const [authLoading, setAuthLoading] = useState(true)
    const [authEmail, setAuthEmail] = useState('')
    const [authPassword, setAuthPassword] = useState('')
    const [authDisplayName, setAuthDisplayName] = useState('')
    const [authError, setAuthError] = useState('')
    const [authSuccessMsg, setAuthSuccessMsg] = useState('')
    const [authLoadingState, setAuthLoadingState] = useState(false)
    const [isSignUp, setIsSignUp] = useState(false)

    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeys = (e) => {
            if (focusedIndex === null) return;
            if (e.code === 'Space') {
                e.preventDefault();
                // We'd need to trigger recording here via a ref or state
            }
            if (e.code === 'KeyR') {
                // Trigger replay
            }
        };
        window.addEventListener('keydown', handleKeys);
        return () => window.removeEventListener('keydown', handleKeys);
    }, [focusedIndex]);

    // Show auth modal only if user is NOT signed in and hasn't seen it
    useEffect(() => {
        const seen = localStorage.getItem('auth_first_visit_shown')
        if (!seen && !user && !authLoading) {
            setShowAuth(true)
        }
    }, [user, authLoading])

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(async (u) => {
            setUser(u)
            setAuthLoading(false)
            if (u) {
                setShowAuth(false)
                localStorage.setItem('auth_first_visit_shown', 'true')

                // Check if onboarding is needed
                const onboardingDone = localStorage.getItem(`onboarding_done_${u.uid}`)
                if (!onboardingDone) {
                    try {
                        const { data } = await api.get('/users/profile')
                        if (!data?.settings?.onboarding_completed) {
                            navigate('/onboarding')
                        } else {
                            localStorage.setItem(`onboarding_done_${u.uid}`, 'true')
                        }
                    } catch (e) {
                        if (e.response?.status === 404) {
                            navigate('/onboarding')
                        }
                    }
                }
            }
        })
        return () => unsubscribe()
    }, [navigate])

    const handleAuthInsideModal = async (e) => {
        if (e) e.preventDefault()
        setAuthError('')
        setAuthSuccessMsg('')
        setAuthLoadingState(true)
        try {
            if (isSignUp) {
                if (!authDisplayName) {
                    setAuthError("Please tell us your name so we can personalize your experience!")
                    setAuthLoadingState(false)
                    return
                }
                await signUpWithEmail(authEmail, authPassword, authDisplayName)
            } else {
                await signInWithEmail(authEmail, authPassword)
            }
            setShowAuth(false)
        } catch (err) {
            setAuthError(getFriendlyErrorMessage(err.code))
        } finally {
            setAuthLoadingState(false)
        }
    }


    useEffect(() => {
        if (!authLoading && !user && transcript) {
            setTranscript(null)
        }
    }, [user, authLoading, transcript])

    const handleTranscribe = async () => {
        if (!user) {
            setShowAuth(true)
            return
        }
        setLoading(true)
        try {
            let textToSegment = ''

            if (tab === 'text') {
                if (!text.trim()) {
                    alert('Please enter some text to transcribe.')
                    setLoading(false)
                    return
                }
                textToSegment = text
            } else if (tab === 'youtube') {
                if (!youtubeUrl.trim()) {
                    alert('Please enter a YouTube URL.')
                    setLoading(false)
                    return
                }
                // 1. Get sentence-split transcript
                const { data: ytResponse } = await api.post('/youtube/transcript', { url: youtubeUrl })

                // Backend now returns { sentences: [], total_sentences: N, full_text: "..." }
                // Use full_text for processing or join sentences
                textToSegment = ytResponse.full_text || ytResponse.sentences.join(' ')

                // Optional: Clean with Gemini
                if (enhance) {
                    const { data: cleaned } = await api.post('/gemini/clean', { text: textToSegment })
                    textToSegment = cleaned
                }
            } else if (tab === 'upload' && file) {
                const form = new FormData()
                form.append('file', file)
                // 1. Transcribe audio
                const { data } = await api.post('/audio/transcribe', form)
                textToSegment = data.transcript

                if (enhance) {
                    const { data: cleaned } = await api.post('/gemini/clean', { text: textToSegment })
                    textToSegment = cleaned
                }
            } else if (tab === 'upload' && !file) {
                alert('Please select a file to upload.')
                setLoading(false)
                return
            }

            // 2. Segment the text
            const { data } = await api.post('/segment', { text: textToSegment })
            setTranscript(data)
        } catch (e) {
            console.error(e)
            alert('Transcription failed: ' + (e?.response?.data?.detail || e.message))
        } finally {
            setLoading(false)
        }
    }

    const onWordAction = async (token, sentence, action, userAudioBlob) => {
        if (action === 'hear') {
            try {
                const url = `${API_BASE}/tts?text=${encodeURIComponent(token.word)}`
                const audio = new Audio(url)

                audio.onerror = () => {
                    console.error('TTS playback failed for word:', token.word)
                    alert('🔊 Failed to play audio. Please try again.')
                }

                await audio.play()
                console.log('Playing TTS for word:', token.word)
            } catch (error) {
                console.error('TTS playback error:', error)
                alert('🔊 Failed to play audio. Please check your connection and try again.')
            }
            return
        }

        if (action === 'save') {
            setSavingWord((s) => ({ ...s, [token.index]: true }))
            try {
                // 1. Upload user audio if available
                let userAudioUrl = null
                if (userAudioBlob) {
                    const form = new FormData()
                    form.append('file', userAudioBlob, 'recording.webm')
                    try {
                        console.log('Uploading user audio...')
                        const { data: uploadData } = await api.post('/audio/upload', form)
                        userAudioUrl = uploadData.url
                        console.log('User audio uploaded:', userAudioUrl)
                    } catch (e) {
                        console.error("Audio upload failed:", e)
                        // Continue without user audio
                    }
                }

                // 2. Get features
                console.log('Fetching word features for:', token.word)
                const { data } = await api.post('/features', { word: token.word, sentence: sentence.text })

                setFeatureData({ ...data, userAudio: userAudioUrl })
                setFeatureOpen(true)
            } catch (e) {
                console.error('Feature extraction failed:', e)
                const errorMsg = e?.response?.data?.detail || e.message || 'Unknown error'
                alert(`❌ Failed to load word details: ${errorMsg}\n\nPlease try again.`)
            } finally {
                setSavingWord((s) => ({ ...s, [token.index]: false }))
            }
        }
    }


    const saveFlashcard = async (data) => {
        try {
            const user = auth?.currentUser
            const uid = user?.uid || "mock_user_id"

            const payload = {
                uid: uid,
                front: data.word,
                back: data.definition,
                example: data.example,
                synonyms: data.synonyms,
                audio: `${API_BASE}/tts?text=${encodeURIComponent(data.word)}`,
                user_audio: data.userAudio
            }

            console.log('Saving flashcard:', payload)
            await api.post('/flashcards/add', payload)
            setFeatureOpen(false)
            alert('✅ Flashcard saved successfully!')
        } catch (e) {
            console.error('Flashcard save failed:', e)
            const errorMsg = e?.response?.data?.detail || e.message || 'Unknown error'
            alert(`❌ Failed to save flashcard: ${errorMsg}\n\nPlease try again.`)
        }
    }

    return (
        <div className="min-h-screen pb-24">
            <Navbar />
            <main className="mx-auto max-w-7xl px-4 pt-20">
                {/* Hero section - Only visible if no transcript */}
                {!transcript && (
                    <>
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            className="text-center mb-16"
                        >
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-widest mb-8">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                                </span>
                                AI-Powered Pronunciation
                            </div>

                            <h1 className="text-5xl sm:text-8xl font-black tracking-tight text-slate-900 dark:text-white mb-8 leading-[1.1]">
                                Master any language using <br />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
                                    the content you love.
                                </span>
                            </h1>

                            <p className="text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-12 font-medium leading-relaxed">
                                The premium desktop tool for shadowing. Simply paste a YouTube link or text <br className="hidden sm:block" />
                                to receive real-time AI feedback on your fluency.
                            </p>

                            {/* Premium Input Bar */}
                            <div className="max-w-3xl mx-auto relative group">
                                {!user && !authLoading && (
                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-2xl z-20 pointer-events-none">
                                        Sign in to access your learning workspace
                                    </div>
                                )}
                                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-[28px] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                                <div className={`relative glass-card p-2 flex flex-col sm:flex-row items-center gap-2 ${!user ? 'cursor-not-allowed' : ''}`}>
                                    <div className={`flex-1 flex items-center px-4 w-full ${!user ? 'pointer-events-none opacity-50' : ''}`}>
                                        <svg className="w-6 h-6 text-slate-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101 m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                        </svg>
                                        <input
                                            type="text"
                                            placeholder={user ? "Paste YouTube Link or Text..." : "Register to start learning..."}
                                            className="w-full bg-transparent border-0 focus:ring-0 text-lg py-4 text-slate-800 dark:text-white placeholder:text-slate-400"
                                            value={tab === 'youtube' ? youtubeUrl : text}
                                            readOnly={!user}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                if (val.includes('youtube.com') || val.includes('youtu.be')) {
                                                    setTab('youtube');
                                                    setYoutubeUrl(val);
                                                } else {
                                                    setTab('text');
                                                    setText(val);
                                                }
                                            }}
                                            onKeyDown={(e) => e.key === 'Enter' && handleTranscribe()}
                                        />
                                    </div>
                                    <button
                                        className={`btn-primary w-full sm:w-auto flex items-center justify-center gap-2 whitespace-nowrap ${!user ? 'opacity-50' : ''}`}
                                        onClick={handleTranscribe}
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <span className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                {user ? 'Start Learning' : 'Sign in to Start'}
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                                </svg>
                                            </>
                                        )}
                                    </button>
                                </div>
                                {!user && !authLoading ? (
                                    <div className="mt-8 text-center">
                                        <button
                                            onClick={() => setShowAuth(true)}
                                            className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                                        >
                                            Don't have an account? Sign up now
                                        </button>
                                    </div>
                                ) : (
                                    <div className="mt-4 flex items-center justify-center gap-6 text-sm text-slate-400 font-medium">
                                        <span>Suggestions:</span>
                                        <button onClick={() => { setTab('youtube'); setYoutubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ') }} className="hover:text-indigo-500 transition-colors underline underline-offset-4 decoration-slate-200 dark:decoration-slate-800">TED Talks</button>
                                        <button onClick={() => { setTab('youtube'); setYoutubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ') }} className="hover:text-indigo-500 transition-colors underline underline-offset-4 decoration-slate-200 dark:decoration-slate-800">Interviews</button>
                                        <button onClick={() => setTab('upload')} className="hover:text-indigo-500 transition-colors underline underline-offset-4 decoration-slate-200 dark:decoration-slate-800 flex items-center gap-1">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                            </svg>
                                            Upload File
                                        </button>
                                    </div>
                                )}
                            </div>
                        </motion.div>

                        {/* App Preview Image */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 1, delay: 0.2 }}
                            className="relative mx-auto max-w-5xl mb-32"
                        >
                            <div className="absolute -inset-4 bg-indigo-500/10 blur-3xl rounded-full"></div>
                            <div className="relative glass-card overflow-hidden p-4">
                                <img
                                    src="https://images.unsplash.com/photo-1587620962725-abab7fe55159?q=80&w=2662&auto=format&fit=crop"
                                    alt="ShadowMe App Interface"
                                    className="w-full h-auto rounded-2xl shadow-2xl"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent flex items-center justify-center">
                                    <button className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center group hover:bg-white/30 transition-all">
                                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                                            <svg className="w-8 h-8 text-indigo-600 ml-1" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M8 5v14l11-7z" />
                                            </svg>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </motion.div>

                        {/* Science of Shadowing Section */}
                        <section className="mb-32">
                            <div className="text-left mb-16">
                                <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-4">The Science of Shadowing</h2>
                                <p className="text-xl text-slate-500 font-medium">Perfect your accent in three simple steps.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                {[
                                    {
                                        step: "01",
                                        title: "Extract",
                                        desc: "AI instantly pulls audio and time-synced transcripts from any YouTube video or raw text input with surgical precision.",
                                        icon: (
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.628.288a6 6 0 01-3.86.517l-2.387-.477a2 2 0 00-1.022.547l-1.162 1.162a2 2 0 00.597 3.32l1.56.444a2 2 0 001.62-.214l1.458-.875a4 4 0 012.336-.571l1.458.875a2 2 0 001.62.214l1.56-.444a2 2 0 00.597-3.32l-1.162-1.162zM12 7V3m0 0L8 7m4-4l4 4" />
                                            </svg>
                                        )
                                    },
                                    {
                                        step: "02",
                                        title: "Shadow",
                                        desc: "Listen and repeat after native speakers. Focus on rhythm, intonation, and speed with intelligent looped segments.",
                                        icon: (
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                            </svg>
                                        )
                                    },
                                    {
                                        step: "03",
                                        title: "Improve",
                                        desc: "Get immediate analysis of your pronunciation accuracy. See visual comparisons of your waveform against the original.",
                                        icon: (
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                            </svg>
                                        )
                                    }
                                ].map((item, i) => (
                                    <motion.div
                                        key={i}
                                        whileHover={{ y: -10 }}
                                        className="glass-card p-10 relative group"
                                    >
                                        <div className="absolute top-8 right-8 text-4xl font-black text-slate-100 dark:text-white/5 transition-colors group-hover:text-indigo-500/10">
                                            {item.step}
                                        </div>
                                        <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-8">
                                            {item.icon}
                                        </div>
                                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">{item.title}</h3>
                                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                                            {item.desc}
                                        </p>
                                    </motion.div>
                                ))}
                            </div>
                        </section>

                        {/* CTA Section */}
                        <section className="mb-32">
                            <motion.div
                                whileHover={{ scale: 1.01 }}
                                className="relative rounded-[48px] overflow-hidden bg-slate-900 dark:bg-slate-800 p-12 sm:p-24 text-center"
                            >
                                <div className="absolute top-0 left-0 w-full h-full opacity-30 bg-[radial-gradient(circle_at_50%_50%,#6366f1,transparent_70%)]"></div>
                                <div className="relative z-10">
                                    <h2 className="text-4xl sm:text-6xl font-black text-white mb-8">Ready to speak like <br className="hidden sm:block" /> a native?</h2>
                                    <p className="text-xl text-slate-400 max-w-xl mx-auto mb-12">
                                        Join language learners worldwide who have redefined their fluency with ShadowMe.
                                    </p>
                                    <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                                        <button onClick={() => setShowAuth(true)} className="btn-primary px-12 py-5 text-lg">Create Free Account</button>
                                        <button className="text-white font-bold hover:text-indigo-400 transition-colors">View Pricing</button>
                                    </div>
                                </div>
                            </motion.div>
                        </section>
                    </>
                )}

                {/* Upload Modal (If tab is upload and no transcript) */}
                {tab === 'upload' && !transcript && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="glass-card max-w-lg w-full p-8"
                        >
                            <div className="flex items-center justify-between mb-8">
                                <h3 className="text-2xl font-bold">Upload Content</h3>
                                <button onClick={() => setTab('youtube')} className="p-2 hover:bg-slate-100 rounded-full">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>
                            <div className="border-2 border-dashed border-slate-200 dark:border-white/10 rounded-[24px] p-12 text-center hover:bg-slate-50 dark:hover:bg-white/5 transition-all cursor-pointer relative group">
                                <input
                                    type="file"
                                    accept="audio/*,video/*,.pdf,.docx,.doc,.pptx,.ppt,image/*"
                                    onChange={(e) => {
                                        const selectedFile = e.target.files?.[0]
                                        setFile(selectedFile)
                                        setFileName(selectedFile ? selectedFile.name : '')
                                    }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                <div className="space-y-4">
                                    <div className="mx-auto w-16 h-16 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                                        </svg>
                                    </div>
                                    <div>
                                        <div className="font-bold text-xl mb-1">
                                            {fileName || "Drop your file here"}
                                        </div>
                                        <div className="text-slate-500">
                                            Audio, Video, or Documents
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <button
                                className="btn-primary w-full mt-8 py-4 text-lg"
                                onClick={handleTranscribe}
                                disabled={!file || loading}
                            >
                                {loading ? "Processing..." : "Continue"}
                            </button>
                        </motion.div>
                    </div>
                )}

                {transcript && (
                    <div className="fixed inset-0 bg-[#F8FAFC] dark:bg-slate-950 flex overflow-hidden z-[200]">
                        {/* Sidebar */}
                        <aside className="w-80 flex-shrink-0 border-r border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900 flex flex-col p-8 overflow-y-auto">
                            <div className="flex items-center gap-3 mb-12">
                                <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="font-black text-xl tracking-tight dark:text-white leading-tight">ShadowMe</div>
                                    <div className="text-[10px] font-black text-slate-400 tracking-[0.2em] uppercase">Pro Edition</div>
                                </div>
                            </div>

                            <div className="mb-12">
                                <div className="relative rounded-[32px] overflow-hidden mb-6 aspect-video group">
                                    <img
                                        src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2671&auto=format&fit=crop"
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                        alt="Video Thumbnail"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                        <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                                            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                        </div>
                                    </div>
                                </div>
                                <h3 className="font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug mb-1">
                                    {tab === 'youtube' ? 'Natural English Conversation: Daily Routines' : 'Text Practice Session'}
                                </h3>
                                <p className="text-sm text-slate-400 font-medium">EnglishWithPro</p>
                            </div>

                            <div className="glass-card !bg-slate-50 dark:!bg-white/5 p-6 mb-12">
                                <div className="flex justify-between items-end mb-4">
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mastery</div>
                                    <div className="text-xl font-black dark:text-white">27%</div>
                                </div>
                                <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden mb-3">
                                    <div className="h-full bg-slate-900 dark:bg-white w-[27%]"></div>
                                </div>
                                <p className="text-[10px] text-slate-400 font-bold">12 / 45 sentences mastered</p>
                            </div>

                            <nav className="flex flex-col gap-2">
                                <button className="sidebar-link active"><span className="text-lg">📊</span> Library</button>
                                <button className="sidebar-link"><span className="text-lg">📝</span> Transcript</button>
                                <button className="sidebar-link"><span className="text-lg">📈</span> Analytics</button>
                                <button className="sidebar-link"><span className="text-lg">⚙️</span> Settings</button>
                            </nav>

                            <div className="mt-auto pt-8">
                                <button
                                    onClick={() => setTranscript(null)}
                                    className="w-full py-4 rounded-2xl border border-slate-200 dark:border-white/10 text-sm font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5 transition-all"
                                >
                                    ← Back to Library
                                </button>
                            </div>
                        </aside>

                        {/* Main Content Area */}
                        <main className="flex-1 flex flex-col overflow-hidden">
                            {/* Header */}
                            <header className="h-24 flex-shrink-0 border-b border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900 px-12 flex items-center justify-between">
                                <div className="flex items-center gap-4 text-xs font-bold text-slate-400">
                                    <span>Library</span>
                                    <span>/</span>
                                    <span className="text-slate-900 dark:text-white uppercase tracking-widest">Transcript Overview</span>
                                </div>

                                <div className="flex items-center gap-12">
                                    <div className="flex items-center gap-4">
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Rank</div>
                                        <div className="bg-slate-100 dark:bg-white/5 px-4 py-1.5 rounded-full text-xs font-black dark:text-white tracking-tight">Top 5%</div>
                                    </div>
                                    <div className="h-8 w-px bg-slate-200 dark:bg-white/10"></div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <div className="font-bold text-slate-900 dark:text-white text-sm">Alex Johnson</div>
                                            <div className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Premium</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-indigo-500/20 overflow-hidden">
                                            <img src="https://ui-avatars.com/api/?name=Alex+Johnson&background=6366f1&color=fff" alt="User" />
                                        </div>
                                    </div>
                                </div>
                            </header>

                            {/* Scrollable Feed */}
                            <div className="flex-1 overflow-y-auto custom-scrollbar p-12 bg-[#F8FAFC] dark:bg-slate-950 pb-40">
                                <div className="max-w-5xl mx-auto">
                                    <div className="flex items-center justify-between mb-12">
                                        <div>
                                            <h2 className="text-5xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Extracted Sentences</h2>
                                            <p className="text-slate-500 font-medium">Analyze and practice each segment of the video.</p>
                                        </div>
                                        <div className="flex gap-3">
                                            <button className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 hover:bg-slate-50 transition-colors">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4.5h18M3 12h18M3 19.5h18" /></svg>
                                                Filter
                                            </button>
                                            <button className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 hover:bg-slate-50 transition-colors">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4.5h18M3 12h18M3 19.5h18" /></svg>
                                                Sort
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        {transcript.sentences.map((s, i) => (
                                            <SentenceCard
                                                key={i}
                                                sentence={s}
                                                language={transcript.language}
                                                videoId={getYouTubeVideoId(youtubeUrl)}
                                                onAssess={async (blob, text, setRes) => {
                                                    const form = new FormData()
                                                    form.append('user_audio', blob, 'recording.webm')
                                                    form.append('target_text', text)
                                                    try {
                                                        const { data } = await api.post('/assess', form)
                                                        setRes(data)
                                                    } catch (e) {
                                                        alert('Assessment failed')
                                                    }
                                                }}
                                                onWordAction={onWordAction}
                                                transcript={transcript}
                                                setFocusedIndex={setFocusedIndex}
                                                setFocusedResult={setFocusedResult}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Player Bar */}
                            <div className="h-24 flex-shrink-0 border-t border-slate-200 dark:border-white/5 bg-white dark:bg-slate-900 flex items-center px-12 gap-12 z-50">
                                <div className="flex items-center gap-4 w-72">
                                    <div className="w-14 h-10 rounded-lg bg-slate-100 dark:bg-white/5 overflow-hidden flex-shrink-0 border border-slate-200 dark:border-white/10">
                                        <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2671&auto=format&fit=crop" className="w-full h-full object-cover" />
                                    </div>
                                    <div className="truncate">
                                        <div className="font-bold text-sm dark:text-white truncate">Natural English Conversation: D...</div>
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">00:18 / 12:45</div>
                                    </div>
                                </div>

                                <div className="flex-1 flex flex-col items-center gap-2">
                                    <div className="flex items-center gap-8">
                                        <button className="player-btn"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" /></svg></button>
                                        <button className="w-12 h-12 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center hover:scale-110 transition-all shadow-xl shadow-slate-900/20">
                                            <svg className="w-6 h-6 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                        </button>
                                        <button className="player-btn"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M16 6h2v12h-2zm-10.5 6l8.5 6V6z" transform="rotate(180 10 12)" /></svg></button>
                                    </div>
                                    <div className="w-full max-w-md h-1 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden relative">
                                        <div className="absolute top-0 left-0 h-full bg-slate-900 dark:bg-white w-[15%]"></div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 w-72 justify-end">
                                    <div className="flex items-center gap-3 group">
                                        <svg className="w-5 h-5 text-slate-400 group-hover:text-slate-900 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                        </svg>
                                        <div className="w-24 h-1 bg-slate-100 dark:bg-white/5 rounded-full relative overflow-hidden">
                                            <div className="absolute top-0 left-0 h-full bg-slate-400 w-[60%]"></div>
                                        </div>
                                    </div>
                                    <button className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-slate-100 transition-all">
                                        <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                        Translations ON
                                    </button>
                                </div>
                            </div>
                        </main>

                        {/* Focused Practice Overlay */}
                        <AnimatePresence>
                            {focusedIndex !== null && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-[300] bg-[#F8FAFC] dark:bg-slate-950 flex flex-col"
                                >
                                    {/* Focused Header */}
                                    <header className="h-24 flex-shrink-0 px-12 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
                                                <span className="text-white font-bold text-sm">S</span>
                                            </div>
                                            <span className="font-bold text-lg dark:text-white">ShadowMe</span>
                                        </div>

                                        <nav className="flex items-center gap-12">
                                            <button className="text-sm font-black text-slate-900 dark:text-white border-b-2 border-slate-900 dark:border-white pb-1">Practice</button>
                                            <button onClick={() => setFocusedIndex(null)} className="text-sm font-black text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">Library</button>
                                            <button className="text-sm font-black text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">Stats</button>
                                            <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-indigo-500/20 overflow-hidden">
                                                <img src="https://ui-avatars.com/api/?name=Alex+Johnson&background=6366f1&color=fff" alt="User" />
                                            </div>
                                        </nav>
                                    </header>

                                    <main className="flex-1 flex flex-col items-center justify-center p-12 relative">
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-12">
                                            Sentence {focusedIndex + 1} / {transcript.sentences.length}
                                        </div>

                                        <div className="focused-card w-full max-w-6xl">
                                            <div className="flex flex-wrap justify-center mb-16">
                                                {transcript.sentences[focusedIndex].words.map((w, i) => {
                                                    const status = focusedResult?.diff?.find(d => d.word.toLowerCase() === w.word.toLowerCase())?.status;
                                                    return (
                                                        <span
                                                            key={i}
                                                            className={`word-large ${status === 'wrong' ? 'error' : status === 'correct' ? 'success' : ''}`}
                                                        >
                                                            {w.word}
                                                        </span>
                                                    )
                                                })}
                                            </div>

                                            {/* Waveform Visualization Mock */}
                                            <div className="flex items-center gap-1 mb-16 h-20">
                                                {[...Array(24)].map((_, i) => (
                                                    <motion.div
                                                        key={i}
                                                        animate={{ height: [20, 40, 20, 60, 20][i % 5] }}
                                                        transition={{ repeat: Infinity, duration: 1, delay: i * 0.05 }}
                                                        className="w-1 bg-slate-900 dark:bg-white rounded-full opacity-20"
                                                    ></motion.div>
                                                ))}
                                                {[...Array(12)].map((_, i) => (
                                                    <motion.div
                                                        key={i}
                                                        animate={{ height: [40, 80, 40, 100, 40][i % 5] }}
                                                        transition={{ repeat: Infinity, duration: 1, delay: i * 0.1 }}
                                                        className="w-1.5 bg-slate-900 dark:bg-white rounded-full mx-0.5"
                                                    ></motion.div>
                                                ))}
                                                {[...Array(24)].map((_, i) => (
                                                    <motion.div
                                                        key={i}
                                                        animate={{ height: [20, 40, 20, 60, 20][i % 5] }}
                                                        transition={{ repeat: Infinity, duration: 1, delay: i * 0.05 }}
                                                        className="w-1 bg-slate-900 dark:bg-white rounded-full opacity-20"
                                                    ></motion.div>
                                                ))}
                                            </div>

                                            {focusedResult && (
                                                <div className="mb-16">
                                                    <div className="text-6xl font-black dark:text-white mb-2">{Math.round(focusedResult.score)}%</div>
                                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Accuracy</div>
                                                </div>
                                            )}

                                            <div className="flex gap-4">
                                                <button className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-10 py-5 rounded-full font-bold flex items-center gap-3 hover:bg-slate-50 transition-all shadow-sm">
                                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                                    Reference
                                                </button>
                                                <button className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-10 py-5 rounded-full font-bold flex items-center gap-3 hover:bg-slate-50 transition-all shadow-sm">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                                                    My Recording
                                                </button>
                                                <button className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-12 py-5 rounded-full font-bold flex items-center gap-3 hover:scale-105 transition-all shadow-xl shadow-slate-900/20">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                                    Try Again
                                                </button>
                                            </div>
                                        </div>

                                        {/* Bottom Navigation */}
                                        <div className="absolute bottom-24 w-full px-24 flex items-center justify-between">
                                            <button
                                                disabled={focusedIndex === 0}
                                                onClick={() => setFocusedIndex(focusedIndex - 1)}
                                                className="nav-text-btn disabled:opacity-20"
                                            >
                                                ← Previous
                                            </button>

                                            <div className="flex gap-3">
                                                {transcript.sentences.slice(0, 5).map((_, i) => (
                                                    <div key={i} className={`nav-dot ${i === focusedIndex ? 'active' : ''}`}></div>
                                                ))}
                                            </div>

                                            <button
                                                onClick={() => setFocusedIndex((focusedIndex + 1) % transcript.sentences.length)}
                                                className="nav-text-btn"
                                            >
                                                Skip →
                                            </button>
                                        </div>

                                        {/* Keyboard Hints */}
                                        <div className="absolute bottom-8 flex gap-8">
                                            <div className="flex items-center text-[10px] font-black text-slate-300 uppercase tracking-widest">
                                                <span className="shortcut-badge">Space</span> Record
                                            </div>
                                            <div className="flex items-center text-[10px] font-black text-slate-300 uppercase tracking-widest">
                                                <span className="shortcut-badge">R</span> Replay
                                            </div>
                                        </div>
                                    </main>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </main>

            <FeatureModal open={featureOpen} onClose={() => setFeatureOpen(false)} data={featureData} onSave={saveFlashcard} />

            {/* Premium Auth Modal */}
            <AnimatePresence>
                {showAuth && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="auth-floating-modal flex flex-col items-center"
                        >
                            <button
                                onClick={() => setShowAuth(false)}
                                className="absolute top-8 right-8 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                    <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
                                </svg>
                            </button>

                            <div className="w-16 h-16 rounded-2xl bg-slate-900 flex items-center justify-center mb-10 shadow-xl">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
                            </div>

                            <header className="text-center mb-10">
                                <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
                                    {isSignUp ? 'Create Account' : 'Welcome Back'}
                                </h1>
                                <p className="text-slate-500 font-medium">
                                    {isSignUp ? 'Start your journey to fluency today.' : 'Sign in to your ShadowMe account'}
                                </p>
                            </header>

                            {authError && (
                                <div className="w-full bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 p-4 rounded-2xl text-sm font-bold mb-6 flex items-center gap-3">
                                    <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    {authError}
                                </div>
                            )}

                            {authSuccessMsg && (
                                <div className="w-full bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/30 text-green-600 dark:text-green-400 p-4 rounded-2xl text-sm font-bold mb-6 flex items-center gap-3">
                                    <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    {authSuccessMsg}
                                </div>
                            )}


                            <form onSubmit={handleAuthInsideModal} className="w-full">
                                <div className="w-full space-y-4 mb-10">
                                    {isSignUp && (
                                        <input
                                            type="text"
                                            placeholder="Full Name"
                                            className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-2xl px-6 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                            value={authDisplayName}
                                            onChange={(e) => setAuthDisplayName(e.target.value)}
                                            required
                                        />
                                    )}
                                    <input
                                        type="email"
                                        placeholder="Email"
                                        className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-2xl px-6 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                        value={authEmail}
                                        onChange={(e) => setAuthEmail(e.target.value)}
                                        required
                                    />
                                    <input
                                        type="password"
                                        placeholder="Password"
                                        className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-2xl px-6 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                        value={authPassword}
                                        onChange={(e) => setAuthPassword(e.target.value)}
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={authLoadingState}
                                    className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-5 rounded-3xl font-black text-sm hover:scale-[1.02] transition-all shadow-xl shadow-slate-900/10 mb-8 flex items-center justify-center gap-2"
                                >
                                    {authLoadingState && <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                                    {isSignUp ? 'Create Account' : 'Continue'}
                                </button>
                            </form>

                            <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest">
                                <button className="hover:text-slate-600 transition-colors" onClick={() => {
                                    if (!authEmail) {
                                        setAuthError("Please enter your email address first so we can send you a reset link.")
                                        return
                                    }
                                    setAuthError('')
                                    setAuthSuccessMsg('')
                                    resetPassword(authEmail)
                                        .then(() => setAuthSuccessMsg("Reset link sent! Check your inbox."))
                                        .catch(e => setAuthError(getFriendlyErrorMessage(e.code)))
                                }}>Forgot password?</button>
                                <span className="opacity-20">•</span>
                                <button
                                    className="hover:text-slate-600 transition-colors"
                                    onClick={() => {
                                        setIsSignUp(!isSignUp)
                                        setAuthError('')
                                        setAuthSuccessMsg('')
                                    }}
                                >

                                    {isSignUp ? 'Sign In' : 'Create account'}
                                </button>
                            </div>

                            <div className="w-full mt-8">
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="h-px bg-slate-100 dark:bg-white/10 flex-1"></div>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Or continue with</span>
                                    <div className="h-px bg-slate-100 dark:bg-white/10 flex-1"></div>
                                </div>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        setAuthError('')
                                        try {
                                            await signInWithGoogle()
                                            setShowAuth(false)
                                        } catch (e) {
                                            setAuthError(getFriendlyErrorMessage(e.code))
                                        }
                                    }}
                                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white py-4 rounded-3xl font-bold text-sm flex items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-white/10 transition-all"
                                >
                                    <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                                    Google Account
                                </button>
                            </div>

                            <div className="mt-12 text-[10px] font-black text-slate-200 uppercase tracking-[0.4em]">
                                SHADOWME AI • FOCUSED LEARNING
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Footer */}
            <footer className="py-20 px-4 border-t border-slate-100 dark:border-white/5 mt-32">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
                    <div className="flex flex-col gap-4 items-center md:items-start">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
                                <span className="text-white font-bold text-xl">S</span>
                            </div>
                            <span className="font-bold text-2xl text-slate-900 dark:text-white tracking-tight">ShadowMe</span>
                        </div>
                        <p className="text-slate-500 max-w-xs text-center md:text-left">
                            The intelligent system for mastering pronunciation. Built for power users and language enthusiasts.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-12 sm:gap-24">
                        <div className="flex flex-col gap-4">
                            <span className="font-bold text-slate-900 dark:text-white uppercase text-xs tracking-widest">Product</span>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">How it Works</a>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Pricing</a>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Community</a>
                        </div>
                        <div className="flex flex-col gap-4">
                            <span className="font-bold text-slate-900 dark:text-white uppercase text-xs tracking-widest">Company</span>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">About Us</a>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Contact</a>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Privacy</a>
                        </div>
                        <div className="flex flex-col gap-4">
                            <span className="font-bold text-slate-900 dark:text-white uppercase text-xs tracking-widest">Support</span>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Help Center</a>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">API Docs</a>
                            <a href="#" className="text-slate-500 hover:text-indigo-600 transition-colors">Feedback</a>
                        </div>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-slate-100 dark:border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 text-slate-400 text-xs font-medium">
                    <div>© 2026 SHADOWME AI. SYSTEM V1.0</div>
                    <div className="flex gap-6">
                        <a href="#">TERMS</a>
                        <a href="#">PRIVACY</a>
                        <a href="#">COOKIES</a>
                    </div>
                </div>
            </footer>
        </div>
    )
}
