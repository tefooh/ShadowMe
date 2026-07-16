import React from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { Audio } from 'expo-av';

interface FeatureModalProps {
    open: boolean;
    onClose: () => void;
    data: any;
    onSave: (data: any) => void;
}

export function FeatureModal({ open, onClose, data, onSave }: FeatureModalProps) {
    const playAudio = async () => {
        if (!data?.word) return;

        try {
            const { sound } = await Audio.Sound.createAsync(
                { uri: `http://127.0.0.1:8000/tts?text=${encodeURIComponent(data.word)}` },
                { shouldPlay: true }
            );

            sound.setOnPlaybackStatusUpdate((status) => {
                if (status.isLoaded && status.didJustFinish) {
                    sound.unloadAsync();
                }
            });
        } catch (e) {
            console.error('Audio playback failed:', e);
        }
    };

    return (
        <Modal
            visible={open}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                className="flex-1 bg-black/60 justify-center items-center p-6"
                activeOpacity={1}
                onPress={onClose}
            >
                <TouchableOpacity
                    activeOpacity={1}
                    onPress={(e) => e.stopPropagation()}
                    className="bg-white dark:bg-slate-900 rounded-[48px] w-full max-w-xl p-12 relative shadow-2xl"
                >
                    {/* Close button */}
                    <TouchableOpacity
                        onPress={onClose}
                        className="absolute top-8 right-8 p-2 rounded-full bg-slate-100 dark:bg-white/5"
                    >
                        <Text className="text-slate-400 text-xl">✕</Text>
                    </TouchableOpacity>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {!data ? (
                            <View className="py-20 items-center">
                                <ActivityIndicator size="large" color="#6366f1" />
                                <Text className="text-xl font-bold dark:text-white mt-6">Analyzing Word...</Text>
                            </View>
                        ) : (
                            <View>
                                {/* Word header */}
                                <View className="mb-12">
                                    <Text className="text-6xl font-black text-slate-900 dark:text-white mb-2">
                                        {data.word}
                                    </Text>
                                    <View className="flex-row items-center gap-3">
                                        <Text className="text-lg text-slate-400 font-medium">
                                            {data.phonetic || '/phonetic/'}
                                        </Text>
                                        <TouchableOpacity onPress={playAudio}>
                                            <Text className="text-2xl">🔊</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Definition */}
                                <View className="mb-12">
                                    <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                                        Definition
                                    </Text>
                                    <Text className="text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                                        {data.definition || 'No definition available'}
                                    </Text>
                                </View>

                                {/* Example */}
                                {data.example && (
                                    <View className="mb-12">
                                        <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                                            Context
                                        </Text>
                                        <View className="border-l-4 border-slate-100 dark:border-white/10 pl-6 py-1">
                                            <Text className="text-xl italic text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                                                "{data.example}"
                                            </Text>
                                        </View>
                                    </View>
                                )}

                                {/* Save button */}
                                <TouchableOpacity
                                    onPress={() => onSave(data)}
                                    className="w-full bg-slate-900 dark:bg-white py-6 rounded-[32px] flex-row items-center justify-center gap-3"
                                >
                                    <Text className="text-2xl">⭐</Text>
                                    <Text className="text-white dark:text-slate-900 font-black text-lg">
                                        Save to Flashcards
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </ScrollView>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
}
