import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { auth, getFirebaseToken } from '@/lib/firebase';
import { API_BASE } from '@/lib/config';
import { Button } from '@/components/chatgpt/Button';
import axios from 'axios';

export default function OnboardingScreen() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState<any>(null);

    const [formData, setFormData] = useState({
        reason: '',
        confidence: '',
        habit: '',
        time_preference: '',
        session_length: '',
        level: 'A2',
        accent: 'US',
        feedback_detail: 'Balanced',
        save_recordings: true,
        auto_save_flashcards: false,
        gender: 'Not Specified'
    });

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((u) => {
            if (u) setUser(u);
            else router.replace('/auth');
        });
        return () => unsubscribe();
    }, []);

    const reasons = ["I want to sound more natural", "I want to speak with confidence", "I want to understand native speakers", "I’m preparing for an exam", "I’m just exploring"];
    const confidenceLevels = ["Not confident yet", "It’s okay, but needs improvement", "I’m confident, just polishing"];
    const habits = ["Watching videos", "Reading or text practice", "Speaking out loud", "A mix of everything"];
    const times = ["Morning", "Evening", "Anytime"];
    const lengths = ["5–10 minutes", "10–20 minutes", "20+ minutes"];

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const token = await getFirebaseToken();
            const payload = {
                email: user.email,
                displayName: user.displayName || 'Guest',
                photoURL: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'Guest')}&background=random`,
                settings: {
                    onboarding_completed: true,
                    onboarding_data: formData,
                    ...formData
                }
            };

            await axios.post(`${API_BASE}/users/profile`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            router.replace('/');
        } catch (e: any) {
            Alert.alert('Error', 'Failed to save profile: ' + (e.response?.data?.detail || e.message));
        } finally {
            setLoading(false);
        }
    };

    const renderOption = (value: string, current: string, setter: (v: string) => void) => (
        <TouchableOpacity
            key={value}
            onPress={() => setter(value)}
            className={`p-6 rounded-3xl border-2 mb-3 ${current === value ? 'border-chatgpt-indigo bg-chatgpt-indigo/5' : 'border-slate-100 dark:border-white/5'}`}
        >
            <Text className={`font-bold text-center ${current === value ? 'text-chatgpt-indigo' : 'text-slate-500'}`}>
                {value}
            </Text>
        </TouchableOpacity>
    );

    return (
        <View className="flex-1 bg-white dark:bg-slate-950 px-8 pt-20">
            <View className="flex-row justify-center gap-2 mb-12">
                {[1, 2, 3].map(i => (
                    <View key={i} className={`h-1 rounded-full ${step === i ? 'w-10 bg-slate-900' : 'w-2 bg-slate-200'}`} />
                ))}
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                {step === 1 && (
                    <View>
                        <Text className="text-3xl font-black text-slate-900 dark:text-white text-center mb-4">The basics.</Text>
                        <Text className="text-slate-500 text-center mb-10">Help us personalize your journey.</Text>

                        <Text className="text-label text-center mb-6">WHY ARE YOU HERE?</Text>
                        {reasons.map(r => renderOption(r, formData.reason, (v) => setFormData({ ...formData, reason: v })))}

                        <View className="h-10" />
                        <Button title="Continue" onPress={() => setStep(2)} disabled={!formData.reason} />
                    </View>
                )}

                {step === 2 && (
                    <View>
                        <Text className="text-3xl font-black text-slate-900 dark:text-white text-center mb-4">Your rhythm.</Text>
                        <Text className="text-slate-500 text-center mb-10">When should we practice?</Text>

                        <Text className="text-label text-center mb-6">PREFERRED TIME</Text>
                        <View className="flex-row flex-wrap justify-between">
                            {times.map(t => (
                                <TouchableOpacity
                                    key={t}
                                    onPress={() => setFormData({ ...formData, time_preference: t })}
                                    className={`w-[30%] p-4 rounded-3xl border-2 items-center ${formData.time_preference === t ? 'border-chatgpt-indigo bg-chatgpt-indigo/5' : 'border-slate-100'}`}
                                >
                                    <Text className="text-sm font-bold">{t}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View className="h-10" />
                        <Button title="Almost there" onPress={() => setStep(3)} disabled={!formData.time_preference} />
                        <TouchableOpacity onPress={() => setStep(1)} className="mt-4 items-center">
                            <Text className="text-slate-400 font-bold">BACK</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {step === 3 && (
                    <View>
                        <Text className="text-3xl font-black text-slate-900 dark:text-white text-center mb-4">Configuration.</Text>
                        <Text className="text-slate-500 text-center mb-10">Technical preferences.</Text>

                        <View className="flex-row justify-between items-center p-6 rounded-3xl bg-slate-50 dark:bg-white/5 mb-4">
                            <Text className="font-bold">English Level</Text>
                            <Text className="text-chatgpt-indigo font-black">{formData.level}</Text>
                        </View>

                        <Button title="Complete Setup" onPress={handleSubmit} loading={loading} />
                        <TouchableOpacity onPress={() => setStep(2)} className="mt-4 items-center">
                            <Text className="text-slate-400 font-bold">BACK</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}
