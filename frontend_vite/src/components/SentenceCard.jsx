import React, { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import WordButton from './WordButton'
import { API_BASE } from '../lib/config'

export default function SentenceCard({ sentence, onAssess, onPlay, language, videoId, onWordAction, result: serverResult, transcript, setFocusedIndex, setFocusedResult }) {
    const [recording, setRecording] = useState(false)
    const [mediaRecorder, setMediaRecorder] = useState(null)
    const [assessing, setAssessing] = useState(false)
    const [result, setResult] = useState(serverResult || null)
    const [lastRecordingBlob, setLastRecordingBlob] = useState(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const audioRef = useRef(null)

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const recorder = new MediaRecorder(stream)
            const chunks = []
            recorder.ondataavailable = (e) => chunks.push(e.data)
            recorder.onstop = async () => {
                const blob = new Blob(chunks, { type: 'audio/webm' })
                setLastRecordingBlob(blob)
                setAssessing(true)
                await onAssess(blob, sentence.text, (res) => {
                    setResult(res)
                })
                setAssessing(false)
                stream.getTracks().forEach(t => t.stop())
            }
            recorder.start()
            setMediaRecorder(recorder)
            setRecording(true)
            setResult(null)
        } catch (e) {
            console.error("Mic Error:", e)
            alert("🎤 Oops! We couldn't access your microphone.")
        }
    }

    const stopRecording = () => {
        if (mediaRecorder && recording) {
            mediaRecorder.stop()
            setRecording(false)
        }
    }

    const handlePlay = () => {
        if (isPlaying && audioRef.current) {
            audioRef.current.pause()
            setIsPlaying(false)
            return
        }
        if (audioRef.current) {
            audioRef.current.play()
            setIsPlaying(true)
            return
        }
        let url = (language === 'en' && videoId && sentence.start !== undefined)
            ? `${API_BASE}/audio/${videoId}#t=${sentence.start},${sentence.end}`
            : `${API_BASE}/tts?text=${encodeURIComponent(sentence.text)}`

        const audio = new Audio(url)
        audioRef.current = audio
        audio.onended = () => setIsPlaying(false)
        audio.onpause = () => setIsPlaying(false)
        audio.onplay = () => setIsPlaying(true)
        audio.play().catch(() => setIsPlaying(false))
    }

    const masteryScore = result?.score || 0;
    const isActive = recording || assessing;

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={`relative flex gap-8 group mb-4 ${isActive ? 'z-20' : 'z-10'}`}
        >
            {/* Timeline element */}
            <div className="flex flex-col items-center pt-2">
                <div className="text-[10px] font-black text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md mb-3 tracking-tighter">
                    {sentence.start_time || "00:00"}
                </div>
                <div className={`timeline-dot ${isActive ? 'bg-slate-900 ring-4 ring-slate-100' : ''}`}></div>
                <div className="timeline-line"></div>
            </div>

            <div className={`flex-1 glass-card p-8 transition-all duration-500 ${isActive ? 'card-active' : 'hover:border-slate-300'}`}>
                {isActive && (
                    <div className="absolute top-0 right-10 -translate-y-1/2 bg-slate-900 text-white text-[10px] font-black px-4 py-1.5 rounded-full tracking-[0.2em]">
                        ACTIVE
                    </div>
                )}

                <div className="flex flex-col gap-2 mb-8">
                    <div className="flex flex-wrap items-center">
                        {sentence.words.map((w, i) => {
                            const status = result?.diff?.find(d => d.word.toLowerCase() === w.word.toLowerCase())?.status
                            return <WordButton
                                key={i}
                                token={w}
                                onClick={(token, action, blob) => onWordAction(token, sentence, action, blob)}
                                status={status}
                                userAudioBlob={lastRecordingBlob}
                            />
                        })}
                    </div>
                    {sentence.translation && (
                        <p className="text-slate-400 font-medium italic">
                            {sentence.translation}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handlePlay}
                            className="w-12 h-12 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-900 dark:text-white hover:scale-110 transition-all"
                        >
                            {isPlaying ? (
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>
                            ) : (
                                <svg className="w-6 h-6 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                            )}
                        </button>
                        <button className="player-btn">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                        </button>
                    </div>

                    <div className="flex items-center gap-6">
                        {result && !isActive && (
                            <div className="text-right">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mastery</div>
                                <div className={`text-2xl font-black ${masteryScore > 80 ? 'text-green-500' : 'text-amber-500'}`}>
                                    {Math.round(masteryScore)}%
                                </div>
                            </div>
                        )}

                        {recording ? (
                            <button
                                onClick={stopRecording}
                                className="bg-slate-900 text-white rounded-full px-8 py-4 flex items-center gap-3 font-bold hover:scale-105 transition-all shadow-xl shadow-slate-900/20"
                            >
                                <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                                Stop & Analyze
                            </button>
                        ) : assessing ? (
                            <div className="flex items-center gap-3 font-black text-xs text-slate-400 uppercase tracking-widest">
                                <span className="animate-spin text-indigo-500 h-4 w-4 border-2 border-current border-t-transparent rounded-full"></span>
                                Analyzing...
                            </div>
                        ) : (
                            <button
                                onClick={() => {
                                    startRecording().catch(console.error)
                                    setFocusedIndex(transcript.sentences.indexOf(sentence));
                                    setFocusedResult(result);
                                }}
                                className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full px-8 py-3 flex items-center gap-2 font-bold hover:bg-slate-100 transition-all text-sm"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                                {result ? "Practice Again" : "Start Practice"}
                            </button>
                        )}
                    </div>
                </div>

                {result && result.feedback && !isActive && (
                    <div className="mt-8 pt-8 border-t border-slate-100 dark:border-white/5 text-sm text-slate-500 italic">
                        " {result.feedback} "
                    </div>
                )}
            </div>
        </motion.div>
    )
}
