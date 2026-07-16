import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { auth, getFirebaseToken } from '@/lib/firebase';
import { API_BASE } from '@/lib/config';
import { Layout } from '@/components/chatgpt/Layout';
import { Button } from '@/components/chatgpt/Button';
import { Input } from '@/components/chatgpt/Input';
import { SentenceCard } from '@/components/shadow/SentenceCard';
import { FeatureModal } from '@/components/shadow/FeatureModal';
import axios from 'axios';
import * as DocumentPicker from 'expo-document-picker';

export default function AppScreen() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [tab, setTab] = useState<'text' | 'youtube' | 'upload'>('text');
    const [text, setText] = useState('I love learning English. This MVP will help me shadow native speakers!');
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [transcript, setTranscript] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [profile, setProfile] = useState<any>(null);
    const [enhance, setEnhance] = useState(true);
    const [featureOpen, setFeatureOpen] = useState(false);
    const [featureData, setFeatureData] = useState<any>(null);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(async (u) => {
            if (u) {
                setUser(u);
                fetchProfile(u);
            } else {
                setUser(null);
                setProfile(null);
            }
        });
        return () => unsubscribe();
    }, []);

    const fetchProfile = async (u: any) => {
        try {
            const token = await u.getIdToken();
            const { data } = await axios.get(`${API_BASE}/users/profile`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setProfile(data);
        } catch (e) {
            console.error('Profile fetch failed', e);
        }
    };

    const handleTranscribe = async () => {
        if (tab === 'text' && !text) return;
        if (tab === 'youtube' && !youtubeUrl) return;

        setLoading(true);
        try {
            const token = await getFirebaseToken();
            const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
            let textToSegment = '';

            if (tab === 'text') {
                textToSegment = text;
            } else if (tab === 'youtube') {
                // 1. Get YouTube transcript
                const { data: ytResponse } = await axios.post(`${API_BASE}/youtube/transcript`,
                    { url: youtubeUrl },
                    config
                );
                textToSegment = ytResponse.full_text || ytResponse.sentences.join(' ');

                // 2. Optional: Clean with Gemini
                if (enhance) {
                    const { data: cleaned } = await axios.post(`${API_BASE}/gemini/clean`,
                        { text: textToSegment },
                        config
                    );
                    textToSegment = cleaned;
                }
            } else if (tab === 'upload') {
                // Pick audio file
                const result = await DocumentPicker.getDocumentAsync({
                    type: ['audio/*', 'video/*'],
                    copyToCacheDirectory: true
                });

                if (result.canceled) {
                    setLoading(false);
                    return;
                }

                const file = result.assets[0];
                const formData = new FormData();

                // Format file for upload
                formData.append('file', {
                    uri: file.uri,
                    name: file.name,
                    type: file.mimeType || 'audio/mpeg',
                } as any);

                // 1. Transcribe audio
                const { data: transcribeData } = await axios.post(
                    `${API_BASE}/audio/transcribe`,
                    formData,
                    {
                        headers: {
                            'Content-Type': 'multipart/form-data',
                            ...(token ? { Authorization: `Bearer ${token}` } : {})
                        }
                    }
                );
                textToSegment = transcribeData.transcript;

                // 2. Optional: Clean with Gemini
                if (enhance) {
                    const { data: cleaned } = await axios.post(`${API_BASE}/gemini/clean`,
                        { text: textToSegment },
                        config
                    );
                    textToSegment = cleaned;
                }
            }

            // 3. Segment the text into sentences
            const { data } = await axios.post(`${API_BASE}/segment`,
                { text: textToSegment },
                config
            );
            setTranscript(data);
        } catch (e: any) {
            console.error('Transcription error:', e);
            Alert.alert('Transcribe Error', e.response?.data?.detail || e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAssess = async (audioUri: string, refText: string) => {
        try {
            const token = await getFirebaseToken();
            const formData = new FormData();

            // In React Native, we need to format the file object for FormData
            const filename = audioUri.split('/').pop() || 'recording.m4a';
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `audio/${match[1]}` : `audio/m4a`;

            formData.append('file', {
                uri: Platform.OS === 'ios' ? audioUri.replace('file://', '') : audioUri,
                name: filename,
                type: type,
            } as any);
            formData.append('text', refText);

            const config = {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                }
            };

            const { data } = await axios.post(`${API_BASE}/assess`, formData, config);
            return data;
        } catch (e: any) {
            console.error('Assess failed', e);
            Alert.alert('Assessment Error', e.response?.data?.detail || 'Failed to analyze audio.');
            return null;
        }
    };

    const onWordAction = async (token: any, sentence: any, action: string) => {
        if (action === 'save') {
            if (!user) {
                Alert.alert('Sign In Required', 'Please sign in to save flashcards.');
                return;
            }

            try {
                const authToken = await getFirebaseToken();

                // Get word features and show modal
                const { data: features } = await axios.post(`${API_BASE}/features`, {
                    word: token.word,
                    sentence: sentence.text
                }, {
                    headers: { Authorization: `Bearer ${authToken}` }
                });

                setFeatureData(features);
                setFeatureOpen(true);
            } catch (e: any) {
                console.error('Feature fetch failed:', e);
                Alert.alert('Error', 'Failed to load word details: ' + (e.response?.data?.detail || e.message));
            }
        }
    };

    const handleSaveFlashcard = async (data: any) => {
        try {
            const authToken = await getFirebaseToken();

            await axios.post(`${API_BASE}/flashcards`, {
                uid: user.uid,
                word: data.word,
                definition: data.definition || "No definition available",
                sentence_context: data.sentence || "",
                example: data.example || "",
                phonetic: data.phonetic || ""
            }, {
                headers: { Authorization: `Bearer ${authToken}` }
            });

            setFeatureOpen(false);
            Alert.alert('Saved', `${data.word} saved to flashcards!`);
        } catch (e: any) {
            console.error('Save flashcard failed:', e);
            Alert.alert('Error', 'Failed to save flashcard: ' + (e.response?.data?.detail || e.message));
        }
    };

    return (
        <Layout title="Conversation">
            <ScrollView className="flex-1 px-6 pt-6 bg-chatgpt-bg dark:bg-dark-bg" contentContainerStyle={{ paddingBottom: 100 }}>
                {!transcript ? (
                    <View className="max-w-2xl mx-auto w-full pt-12">
                        <Text className="text-hero text-center mb-4">How would you like to practice today?</Text>
                        <Text className="text-caption text-center mb-12">Choose an input method and I'll prepare a session for you.</Text>

                        <View className="flex-row bg-slate-100 dark:bg-white/5 p-1 rounded-2xl mb-8">
                            {(['text', 'youtube', 'upload'] as const).map(t => (
                                <TouchableOpacity
                                    key={t}
                                    onPress={() => setTab(t)}
                                    className={`flex-1 py-3 rounded-xl items-center ${tab === t ? 'bg-white dark:bg-slate-800 shadow-sm' : ''}`}
                                >
                                    <Text className={`font-bold capitalize ${tab === t ? 'text-chatgpt-indigo' : 'text-chatgpt-secondary'}`}>{t}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {tab === 'text' && (
                            <>
                                <Input
                                    placeholder="Paste some text here..."
                                    multiline
                                    numberOfLines={6}
                                    value={text}
                                    onChangeText={setText}
                                    style={{ height: 150, textAlignVertical: 'top' }}
                                />
                                <TouchableOpacity
                                    onPress={() => setEnhance(!enhance)}
                                    className="flex-row items-center gap-2 mb-6"
                                >
                                    <View className={`w-5 h-5 rounded border-2 ${enhance ? 'bg-chatgpt-indigo border-chatgpt-indigo' : 'border-slate-300'} items-center justify-center`}>
                                        {enhance && <Text className="text-white text-xs">✓</Text>}
                                    </View>
                                    <Text className="text-sm text-chatgpt-secondary">Enhance with AI (recommended)</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        {tab === 'youtube' && (
                            <>
                                <Input
                                    placeholder="YouTube URL (e.g., https://youtube.com/watch?v=...)"
                                    value={youtubeUrl}
                                    onChangeText={setYoutubeUrl}
                                />
                                <TouchableOpacity
                                    onPress={() => setEnhance(!enhance)}
                                    className="flex-row items-center gap-2 mb-6"
                                >
                                    <View className={`w-5 h-5 rounded border-2 ${enhance ? 'bg-chatgpt-indigo border-chatgpt-indigo' : 'border-slate-300'} items-center justify-center`}>
                                        {enhance && <Text className="text-white text-xs">✓</Text>}
                                    </View>
                                    <Text className="text-sm text-chatgpt-secondary">Clean transcript with AI</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        {tab === 'upload' && (
                            <>
                                <View className="border-2 border-dashed border-slate-200 dark:border-white/10 rounded-3xl p-12 items-center mb-8">
                                    <Text className="text-4xl mb-4">🎵</Text>
                                    <Text className="font-bold text-chatgpt-text dark:text-dark-text mb-2">Audio/Video Upload</Text>
                                    <Text className="text-caption text-center">Click "Start Practice Session" to choose a file</Text>
                                    <Text className="text-caption text-center mt-1">Supports MP3, WAV, MP4, and more</Text>
                                </View>
                                <TouchableOpacity
                                    onPress={() => setEnhance(!enhance)}
                                    className="flex-row items-center gap-2 mb-6"
                                >
                                    <View className={`w-5 h-5 rounded border-2 ${enhance ? 'bg-chatgpt-indigo border-chatgpt-indigo' : 'border-slate-300'} items-center justify-center`}>
                                        {enhance && <Text className="text-white text-xs">✓</Text>}
                                    </View>
                                    <Text className="text-sm text-chatgpt-secondary">Clean transcript with AI</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        <Button
                            title="Start Practice Session"
                            onPress={handleTranscribe}
                            loading={loading}
                            disabled={loading || (tab === 'text' && !text) || (tab === 'youtube' && !youtubeUrl)}
                        />
                    </View>
                ) : (
                    <View className="max-w-4xl mx-auto w-full">
                        <View className="flex-row items-center justify-between mb-10">
                            <TouchableOpacity onPress={() => setTranscript(null)} className="flex-row items-center gap-2">
                                <Text className="text-chatgpt-indigo font-bold">← New Session</Text>
                            </TouchableOpacity>
                            <Text className="text-label">Active Session</Text>
                        </View>

                        <Text className="text-section mb-2">{transcript.title || 'Practice Session'}</Text>
                        <Text className="text-caption mb-12">Total {transcript.sentences?.length || 0} sentences</Text>

                        {transcript.sentences?.map((sentence: any, i: number) => (
                            <SentenceCard
                                key={i}
                                sentence={sentence}
                                onAssess={handleAssess}
                                onWordAction={onWordAction}
                            />
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* Persistent Bottom Bar (ChatGPT style) */}
            <View className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white dark:from-dark-bg via-white dark:via-dark-bg to-transparent">
                <View className="max-w-4xl mx-auto w-full flex-row items-center gap-4 bg-chatgpt-bg dark:bg-dark-bg border border-chatgpt-border dark:border-dark-border rounded-3xl p-2 px-4 shadow-chatgpt">
                    <TouchableOpacity className="p-2">
                        <Text className="text-xl">📎</Text>
                    </TouchableOpacity>
                    <Text className="flex-1 text-chatgpt-secondary italic">Ask AI for help with this session...</Text>
                    <TouchableOpacity className="bg-chatgpt-indigo p-3 rounded-2xl">
                        <Text className="text-white">⬆</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Feature Modal */}
            <FeatureModal
                open={featureOpen}
                onClose={() => setFeatureOpen(false)}
                data={featureData}
                onSave={handleSaveFlashcard}
            />
        </Layout>
    );
}
