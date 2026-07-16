import React, { useState } from 'react'
import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'

export default function Pricing() {
    const [billingCycle, setBillingCycle] = useState('monthly')

    const plans = [
        {
            name: 'Free',
            price: '0',
            credits: '30 credits / mo',
            features: [
                'Text input only',
                'Limited audio features',
                'No long YouTube videos',
                'Standard AI feedback',
                'Best for exploration'
            ],
            buttonText: 'Get Started',
            popular: false
        },
        {
            name: 'Starter',
            price: '5',
            credits: '150 credits / mo',
            features: [
                'Short YouTube videos',
                'Basic pronunciation feedback',
                'Audio recording enabled',
                '7-day storage',
                'Full content library'
            ],
            buttonText: 'Choose Starter',
            popular: false
        },
        {
            name: 'Pro',
            price: '12',
            credits: '500 credits / mo',
            features: [
                'Full YouTube support',
                'Detailed pronunciation feedback',
                'Priority processing',
                '30-day storage',
                'Export anytime'
            ],
            buttonText: 'Upgrade to Pro',
            popular: true
        },
        {
            name: 'Power User',
            price: '25',
            credits: '1,200 credits / mo',
            features: [
                'Unlimited text',
                'Heavy audio usage',
                'Long videos enabled',
                'Advanced feedback',
                'Priority AI queue'
            ],
            buttonText: 'Go Power User',
            popular: false
        }
    ]

    const topUps = [
        { credits: '50', price: '3', badge: '' },
        { credits: '100', price: '5', badge: '' },
        { credits: '250', price: '10', badge: 'Best Value' }
    ]

    const usageTable = [
        {
            category: 'Text-Based', items: [
                { action: 'Clean transcript (Gemini)', cost: '1 credit / 1,000 chars' },
                { action: 'Segment text into sentences', cost: '1 credit' },
                { action: 'Word meaning & example', cost: '1 credit' },
                { action: 'Save/Export flashcards', cost: '0 credits' }
            ]
        },
        {
            category: 'Audio & YouTube', items: [
                { action: 'YouTube transcript (captions)', cost: '3 credits' },
                { action: 'YouTube transcript (Whisper)', cost: '8 credits' },
                { action: 'Reference audio extraction', cost: '2 credits' },
                { action: 'User voice transcription', cost: '3 credits' },
                { action: 'Pronunciation comparison', cost: '4 credits' },
                { action: 'Detailed feedback', cost: '+2 credits' }
            ]
        }
    ]

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 pb-24">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 pt-32">
                {/* Header */}
                <div className="text-center mb-20">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-5xl sm:text-7xl font-black text-slate-900 dark:text-white mb-6 tracking-tight"
                    >
                        Subscription Plans Overview
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-xl text-slate-500 font-medium max-w-2xl mx-auto"
                    >
                        Choose the perfect plan to master your pronunciation with real-life AI shadowing. Upgrade or downgrade at any time.
                    </motion.p>
                </div>

                {/* Pricing Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-32">
                    {plans.map((plan, i) => (
                        <motion.div
                            key={plan.name}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className={`pricing-card ${plan.popular ? 'popular' : ''}`}
                        >
                            {plan.popular && <div className="pricing-badge">Best Value</div>}

                            <div className="mb-8">
                                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-4">{plan.name}</h3>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-5xl font-black text-slate-900 dark:text-white">${plan.price}</span>
                                    <span className="text-slate-400 font-bold text-sm">/mo</span>
                                </div>
                            </div>

                            <button className={`w-full py-4 rounded-full font-black text-sm mb-10 transition-all ${plan.popular ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'bg-slate-100 dark:bg-white/5 text-slate-900 dark:text-white hover:bg-slate-200'}`}>
                                {plan.buttonText}
                            </button>

                            <div className="space-y-4 flex-1">
                                <div className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-6">{plan.credits}</div>
                                {plan.features.map((feature, idx) => (
                                    <div key={idx} className="feature-list-item">
                                        <svg className="feature-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
                                        {feature}
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Top-Ups */}
                <section className="mb-32">
                    <div className="text-center mb-16">
                        <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-4">Credit Top-Up Packages</h2>
                        <p className="text-slate-500 font-medium">Ran out of credits? Top up anytime to keep shadowing and perfecting your pronunciation.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                        {topUps.map((pack, i) => (
                            <motion.div
                                key={i}
                                whileHover={{ y: -10 }}
                                className={`pricing-card ${pack.badge ? 'popular border-indigo-500/50' : ''}`}
                            >
                                {pack.badge && <div className="pricing-badge">{pack.badge}</div>}
                                <div className="text-center">
                                    <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Standard Pack</div>
                                    <div className="text-6xl font-black text-slate-900 dark:text-white mb-2">{pack.credits}</div>
                                    <div className="text-lg font-bold text-slate-500 mb-8">Credits</div>

                                    <div className="text-4xl font-black text-indigo-600 mb-8">${pack.price} <span className="text-sm text-slate-400 tracking-normal font-medium">one-time</span></div>

                                    <button className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-5 rounded-3xl font-black text-sm hover:scale-[1.02] transition-all">
                                        Buy Now
                                    </button>

                                    <div className="mt-8 space-y-3">
                                        <div className="flex items-center justify-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                            <svg className="w-3 h-3 text-indigo-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                                            Shadow real-life content
                                        </div>
                                        <div className="flex items-center justify-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                            <svg className="w-3 h-3 text-indigo-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                                            Advanced AI pronunciation
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* Credit Math (How it works) */}
                <section className="max-w-4xl mx-auto mb-32 bg-white dark:bg-slate-900 rounded-[48px] p-12 border border-slate-100 dark:border-white/5">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">How Credits Work</h2>
                        <p className="text-slate-500 font-medium">Credits represent "AI Energy". Simple actions cost less, complex AI analysis costs more.</p>
                    </div>

                    <div className="space-y-12">
                        {usageTable.map((cat, i) => (
                            <div key={i}>
                                <h3 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.3em] mb-6">{cat.category}</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
                                    {cat.items.map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-center py-4 border-b border-slate-50 dark:border-white/5">
                                            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{item.action}</span>
                                            <span className="credit-pill">{item.cost}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* FAQ Section */}
                <section className="max-w-4xl mx-auto pb-32">
                    <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-16 text-center">Frequently Asked Questions</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-20">
                        <div className="faq-item">
                            <h3 className="faq-question">Can I switch plans later?</h3>
                            <p className="faq-answer">Yes, you can upgrade or downgrade your plan at any time through your account settings. Changes take effect immediately.</p>
                        </div>
                        <div className="faq-item">
                            <h3 className="faq-question">What is "real-life content"?</h3>
                            <p className="faq-answer">ShadowMe allows you to import audio from YouTube videos, podcasts, and news articles to practice with content you actually care about.</p>
                        </div>
                        <div className="faq-item">
                            <h3 className="faq-question">How does the AI feedback work?</h3>
                            <p className="faq-answer">Our proprietary AI analyzes your pitch, rhythm, and phonemes in real-time, comparing them to native speaker models to give instant corrections.</p>
                        </div>
                        <div className="faq-item">
                            <h3 className="faq-question">Is there a group discount?</h3>
                            <p className="faq-answer">We offer specialized pricing for education institutions and teams of 10 or more. Contact our sales team for a custom quote.</p>
                        </div>
                    </div>
                </section>

                {/* Footer Brand */}
                <div className="flex flex-col items-center gap-8 py-20 border-t border-slate-100 dark:border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
                            <span className="text-white font-bold text-lg">S</span>
                        </div>
                        <span className="font-black text-2xl dark:text-white tracking-tight">ShadowMe</span>
                    </div>
                    <div className="flex gap-10 text-xs font-black text-slate-400 uppercase tracking-widest">
                        <a href="#" className="hover:text-slate-600 transition-colors">Terms of Service</a>
                        <a href="#" className="hover:text-slate-600 transition-colors">Privacy Policy</a>
                        <a href="#" className="hover:text-slate-600 transition-colors">Contact Support</a>
                    </div>
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-4">
                        © 2026 SHADOWME AI. ALL RIGHTS RESERVED.
                    </p>
                </div>
            </main>
        </div>
    )
}
