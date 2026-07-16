import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Layout } from '@/components/chatgpt/Layout';
import { auth, getFirebaseToken } from '@/lib/firebase';
import { API_BASE } from '@/lib/config';
import axios from 'axios';

export default function FlashcardsScreen() {
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadFlashcards();
    }, []);

    const loadFlashcards = async () => {
        setLoading(true);
        try {
            const token = await getFirebaseToken();
            const user = auth.currentUser;
            if (!user) return;

            const { data } = await axios.get(`${API_BASE}/flashcards?uid=${user.uid}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setItems(data);
        } catch (err) {
            console.error('Failed to load flashcards', err);
        } finally {
            setLoading(false);
        }
    };

    const deleteItem = async (id: string) => {
        try {
            const token = await getFirebaseToken();
            await axios.delete(`${API_BASE}/flashcards/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setItems(prev => prev.filter(it => it.id !== id));
        } catch (err) {
            Alert.alert('Error', 'Failed to delete card');
        }
    };

    return (
        <Layout title="Flashcards">
            <ScrollView className="flex-1 px-8 pt-12 bg-chatgpt-bg dark:bg-dark-bg">
                <View className="max-w-4xl mx-auto w-full">
                    <Text className="text-hero mb-2">Your Library</Text>
                    <Text className="text-caption mb-12">Manage and review your saved vocabulary.</Text>

                    {loading ? (
                        <View className="py-20 items-center">
                            <ActivityIndicator size="large" color="#6366f1" />
                        </View>
                    ) : items.length === 0 ? (
                        <View className="py-20 items-center border-2 border-dashed border-slate-100 dark:border-white/5 rounded-[40px]">
                            <Text className="text-4xl mb-4">📚</Text>
                            <Text className="text-lg font-bold dark:text-white">Empty library</Text>
                            <Text className="text-slate-500 text-center px-12">Practice some sentences and save words to see them here.</Text>
                        </View>
                    ) : (
                        <View className="gap-6 flex-row flex-wrap">
                            {items.map((it) => (
                                <View key={it.id} className="w-full md:w-[48%] card-chatgpt p-8">
                                    <View className="flex-row justify-between items-start mb-4">
                                        <View>
                                            <Text className="text-2xl font-black text-chatgpt-indigo mb-1">{it.word}</Text>
                                            <Text className="text-xs font-bold text-slate-400 uppercase">Intermediate</Text>
                                        </View>
                                        <TouchableOpacity onPress={() => deleteItem(it.id)}>
                                            <Text className="text-red-400 font-bold">Delete</Text>
                                        </TouchableOpacity>
                                    </View>

                                    <Text className="text-body font-bold mb-6">
                                        {it.definition || "Searching for definition..."}
                                    </Text>

                                    <View className="mt-auto flex-row justify-between items-center opacity-40">
                                        <Text className="text-[10px] font-black uppercase tracking-widest">{it.source || 'General'}</Text>
                                        <TouchableOpacity className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/5 items-center justify-center">
                                            <Text>🔊</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}

                    <View className="h-20" />
                </View>
            </ScrollView>
        </Layout>
    );
}
