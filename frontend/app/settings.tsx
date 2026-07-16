import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, Alert, ActivityIndicator } from 'react-native';
import { Layout } from '@/components/chatgpt/Layout';
import { auth, getFirebaseToken, logout } from '@/lib/firebase';
import { Button } from '@/components/chatgpt/Button';
import { Input } from '@/components/chatgpt/Input';
import { API_BASE } from '@/lib/config';
import axios from 'axios';

export default function SettingsScreen() {
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [newName, setNewName] = useState('');

    const [settings, setSettings] = useState({
        voiceFeedback: true,
        reminders: false,
        speed: '1.0x',
    });

    useEffect(() => {
        const user = auth.currentUser;
        if (user) fetchProfile(user);
        else setLoading(false);
    }, []);

    const fetchProfile = async (u: any) => {
        try {
            const token = await u.getIdToken();
            const { data } = await axios.get(`${API_BASE}/users/profile`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setProfile(data);
            setNewName(data.displayName || '');
            if (data.settings) {
                setSettings({
                    voiceFeedback: data.settings.voiceFeedback ?? true,
                    reminders: data.settings.reminders ?? false,
                    speed: data.settings.speed ?? '1.0x',
                });
            }
        } catch (e) {
            console.error('Failed to fetch profile', e);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const token = await getFirebaseToken();
            const payload = {
                displayName: newName,
                email: profile.email,
                settings: {
                    ...profile.settings,
                    ...settings
                }
            };
            await axios.post(`${API_BASE}/users/profile`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            });
            Alert.alert('Success', 'Settings saved!');
        } catch (e: any) {
            Alert.alert('Error', e.response?.data?.detail || e.message);
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        // Router usually handles redirect via auth listener
    };

    if (loading) {
        return (
            <View className="flex-1 items-center justify-center bg-white dark:bg-slate-950">
                <ActivityIndicator size="large" color="#6366f1" />
            </View>
        );
    }

    return (
        <Layout title="Settings">
            <ScrollView className="flex-1 px-8 pt-12 bg-chatgpt-bg dark:bg-dark-bg">
                <View className="max-w-4xl mx-auto w-full pb-20">
                    <Text className="text-hero mb-12">Settings</Text>

                    <View className="card-chatgpt p-10 mb-10 flex-row items-center gap-10">
                        <View className="w-24 h-24 rounded-full bg-slate-100 items-center justify-center">
                            <Text className="text-4xl">👤</Text>
                        </View>
                        <View className="flex-1">
                            <Input
                                label="Display Name"
                                value={newName}
                                onChangeText={setNewName}
                                containerStyle="mb-0"
                            />
                            <Text className="text-xs text-slate-400 mt-2">{profile?.email}</Text>
                        </View>
                    </View>

                    <View className="card-chatgpt p-10 mb-10 gap-8">
                        <View className="flex-row items-center justify-between">
                            <View>
                                <Text className="text-lg font-bold dark:text-white">Voice Feedback</Text>
                                <Text className="text-caption">Hear real-time corrections</Text>
                            </View>
                            <Switch
                                value={settings.voiceFeedback}
                                onValueChange={(v) => setSettings({ ...settings, voiceFeedback: v })}
                                trackColor={{ true: '#6366f1' }}
                            />
                        </View>

                        <View className="flex-row items-center justify-between">
                            <View>
                                <Text className="text-lg font-bold dark:text-white">Daily Reminders</Text>
                                <Text className="text-caption">Stay consistent with practice</Text>
                            </View>
                            <Switch
                                value={settings.reminders}
                                onValueChange={(v) => setSettings({ ...settings, reminders: v })}
                                trackColor={{ true: '#6366f1' }}
                            />
                        </View>
                    </View>

                    <View className="flex-row gap-4">
                        <Button
                            title="Save Changes"
                            onPress={handleSave}
                            loading={saving}
                            className="flex-1"
                        />
                        <Button
                            title="Logout"
                            onPress={handleLogout}
                            variant="secondary"
                            className="w-32"
                            textStyle={{ color: '#ef4444' }}
                        />
                    </View>
                </View>
            </ScrollView>
        </Layout>
    );
}
