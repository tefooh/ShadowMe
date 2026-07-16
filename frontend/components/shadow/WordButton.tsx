import React, { useState } from 'react';
import { TouchableOpacity, Text, View, Modal, ActivityIndicator, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { API_BASE } from '@/lib/config';

interface WordButtonProps {
    word: string;
    status?: 'correct' | 'wrong' | 'missing' | 'saved';
    onAction: (action: 'hear' | 'save') => Promise<void>;
    loading?: boolean;
}

export function WordButton({ word, status, onAction, loading }: WordButtonProps) {
    const [showMenu, setShowMenu] = useState(false);
    const [internalLoading, setInternalLoading] = useState(false);

    const getStatusStyles = () => {
        switch (status) {
            case 'correct': return 'bg-green-100 dark:bg-green-900/30 border-green-200';
            case 'wrong': return 'bg-red-100 dark:bg-red-900/30 border-red-200';
            case 'missing': return 'bg-amber-100 dark:bg-amber-900/30 border-amber-200';
            case 'saved': return 'bg-chatgpt-indigo/10 border-chatgpt-indigo/20';
            default: return 'bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/10';
        }
    };

    const getStatusTextStyles = () => {
        switch (status) {
            case 'correct': return 'text-green-700 dark:text-green-400';
            case 'wrong': return 'text-red-700 dark:text-red-400';
            case 'missing': return 'text-amber-700 dark:text-amber-400';
            case 'saved': return 'text-chatgpt-indigo';
            default: return 'text-chatgpt-text dark:text-dark-text';
        }
    };

    const handleAction = async (type: 'hear' | 'save') => {
        setShowMenu(false);
        setInternalLoading(true);

        if (type === 'hear') {
            try {
                const { sound } = await Audio.Sound.createAsync(
                    { uri: `${API_BASE}/tts?text=${encodeURIComponent(word)}` },
                    { shouldPlay: true }
                );

                sound.setOnPlaybackStatusUpdate((status) => {
                    if (status.isLoaded && status.didJustFinish) {
                        sound.unloadAsync();
                    }
                });
            } catch (e) {
                console.error('TTS failed:', e);
                Alert.alert('Error', 'Failed to play audio');
            }
            setInternalLoading(false);
        } else {
            await onAction(type);
            setInternalLoading(false);
        }
    };

    return (
        <View className="mr-2 mb-2">
            <TouchableOpacity
                onPress={() => setShowMenu(true)}
                disabled={loading || internalLoading}
                className={`px-3 py-2 rounded-xl border ${getStatusStyles()}`}
            >
                {internalLoading ? (
                    <ActivityIndicator size="small" color="#6366f1" />
                ) : (
                    <Text className={`font-semibold ${getStatusTextStyles()}`}>{word}</Text>
                )}
            </TouchableOpacity>

            <Modal
                visible={showMenu}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowMenu(false)}
            >
                <TouchableOpacity
                    className="flex-1 bg-black/20 justify-center items-center"
                    activeOpacity={1}
                    onPress={() => setShowMenu(false)}
                >
                    <View className="bg-white dark:bg-slate-900 rounded-3xl p-2 w-64 shadow-xl border border-slate-100 dark:border-white/5">
                        <TouchableOpacity
                            onPress={() => handleAction('hear')}
                            className="flex-row items-center gap-3 p-4 rounded-2xl active:bg-slate-50 dark:active:bg-white/5"
                        >
                            <Text className="text-xl">🔊</Text>
                            <Text className="font-bold dark:text-white">Hear Word</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => handleAction('save')}
                            className="flex-row items-center gap-3 p-4 rounded-2xl active:bg-slate-50 dark:active:bg-white/5"
                        >
                            <Text className="text-xl">💾</Text>
                            <Text className="font-bold dark:text-white">Save Flashcard</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}
