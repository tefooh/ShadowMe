import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { WordButton } from './WordButton';
import { API_BASE } from '@/lib/config';
import { Audio } from 'expo-av';

interface SentenceCardProps {
    sentence: any;
    onAssess: (audioUri: string, text: string) => Promise<any>;
    onWordAction: (token: any, sentence: any, action: string) => void;
    result?: any;
}

export function SentenceCard({ sentence, onAssess, onWordAction, result: initialResult }: SentenceCardProps) {
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [assessing, setAssessing] = useState(false);
    const [result, setResult] = useState(initialResult || null);
    const [isPlaying, setIsPlaying] = useState(false);
    const soundRef = useRef<Audio.Sound | null>(null);

    const startRecording = async () => {
        try {
            const permission = await Audio.requestPermissionsAsync();
            if (permission.status !== 'granted') return;

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording: newRecording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            setRecording(newRecording);
            setIsRecording(true);
            setResult(null);
        } catch (err) {
            console.error('Failed to start recording', err);
            Alert.alert('Error', 'Could not start recording');
        }
    };

    const stopRecording = async () => {
        if (!recording) return;
        setIsRecording(false);
        setAssessing(true);
        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            if (uri) {
                const res = await onAssess(uri, sentence.text);
                setResult(res);
            }
        } catch (err) {
            console.error('Failed to stop recording', err);
        } finally {
            setRecording(null);
            setAssessing(false);
        }
    };

    const playReference = async () => {
        if (isPlaying) {
            await soundRef.current?.stopAsync();
            setIsPlaying(false);
            return;
        }

        try {
            const url = `${API_BASE}/tts?text=${encodeURIComponent(sentence.text)}`;
            const { sound } = await Audio.Sound.createAsync(
                { uri: url },
                { shouldPlay: true }
            );
            soundRef.current = sound;
            setIsPlaying(true);
            sound.setOnPlaybackStatusUpdate((status) => {
                if (status.isLoaded && status.didJustFinish) {
                    setIsPlaying(false);
                }
            });
        } catch (err) {
            console.error('Playback failed', err);
        }
    };

    const masteryScore = result?.score || 0;

    return (
        <View className={`card-chatgpt mb-6 ${isRecording ? 'border-chatgpt-indigo' : ''}`}>
            {isRecording && (
                <View className="absolute top-0 right-6 -translate-y-1/2 bg-red-500 rounded-full px-3 py-1">
                    <Text className="text-[10px] text-white font-black uppercase tracking-widest">Recording</Text>
                </View>
            )}

            <View className="flex-row flex-wrap mb-4">
                {sentence.words.map((w: any, i: number) => {
                    const status = result?.diff?.find((d: any) => d.word.toLowerCase() === w.word.toLowerCase())?.status;
                    return (
                        <WordButton
                            key={i}
                            word={w.word}
                            status={status}
                            onAction={(action) => Promise.resolve(onWordAction(w, sentence, action))}
                        />
                    );
                })}
            </View>

            {sentence.translation && (
                <Text className="text-chatgpt-secondary italic mb-6">
                    {sentence.translation}
                </Text>
            )}

            <View className="flex-row items-center justify-between">
                <TouchableOpacity
                    onPress={playReference}
                    className="w-12 h-12 rounded-full bg-slate-50 dark:bg-white/5 items-center justify-center"
                >
                    <Text className="text-xl">{isPlaying ? '⏸' : '🔊'}</Text>
                </TouchableOpacity>

                <View className="flex-row items-center gap-4">
                    {result && !isRecording && (
                        <View className="items-end mr-4">
                            <Text className="text-label">Mastery</Text>
                            <Text className={`text-xl font-black ${masteryScore > 80 ? 'text-green-500' : 'text-amber-500'}`}>
                                {Math.round(masteryScore)}%
                            </Text>
                        </View>
                    )}

                    {isRecording ? (
                        <TouchableOpacity
                            onPress={stopRecording}
                            className="bg-red-500 px-6 py-3 rounded-full flex-row items-center gap-2"
                        >
                            <View className="w-2 h-2 bg-white rounded-full animate-pulse" />
                            <Text className="text-white font-bold">Stop</Text>
                        </TouchableOpacity>
                    ) : assessing ? (
                        <View className="flex-row items-center gap-2">
                            <ActivityIndicator size="small" color="#6366f1" />
                            <Text className="text-label">Analyzing...</Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            onPress={startRecording}
                            className="bg-chatgpt-indigo/10 px-6 py-3 rounded-full flex-row items-center gap-2 border border-chatgpt-indigo/20"
                        >
                            <Text className="text-xl">🎤</Text>
                            <Text className="text-chatgpt-indigo font-bold">{result ? "Practice Again" : "Practice"}</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </View>
    );
}
