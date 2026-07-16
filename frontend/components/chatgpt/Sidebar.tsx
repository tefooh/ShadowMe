import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Platform, Linking } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { IconSymbol } from '../ui/icon-symbol';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';

export function Sidebar({ onClose }: { onClose?: () => void }) {
    const router = useRouter();
    const pathname = usePathname();

    const navItems = [
        { label: 'Chat & Shadow', icon: 'message.fill', path: '/' },
        { label: 'Flashcards', icon: 'book.closed.fill', path: '/flashcards' },
        { label: 'Settings', icon: 'gearshape.fill', path: '/settings' },
    ];

    const handleNav = (path: string) => {
        router.replace(path as any);
        if (onClose) onClose();
    };

    const handleUpgrade = async () => {
        const pricingUrl = 'https://shadowme.com/pricing';

        if (Platform.OS === 'web') {
            // On web, redirect directly
            Linking.openURL(pricingUrl);
        } else {
            // On mobile, open in native sheet
            await openBrowserAsync(pricingUrl, {
                presentationStyle: WebBrowserPresentationStyle.AUTOMATIC,
            });
        }

        if (onClose) onClose();
    };

    return (
        <View className="w-80 h-full bg-chatgpt-sidebar dark:bg-dark-sidebar border-r border-chatgpt-border dark:border-dark-border p-6 pt-12">
            <View className="flex-row items-center gap-3 mb-10">
                <View className="w-10 h-10 rounded-xl bg-chatgpt-text dark:bg-dark-text items-center justify-center">
                    <Text className="text-white dark:text-chatgpt-sidebar font-bold text-xl">S</Text>
                </View>
                <Text className="text-xl font-bold dark:text-dark-text tracking-tight">ShadowMe</Text>
            </View>

            <ScrollView className="flex-1">
                <View className="gap-2">
                    {navItems.map((item) => {
                        const isActive = pathname === item.path;
                        return (
                            <TouchableOpacity
                                key={item.path}
                                onPress={() => handleNav(item.path)}
                                className={`flex-row items-center gap-3 px-4 py-3 rounded-xl ${isActive ? 'bg-white dark:bg-white/10 shadow-sm' : ''}`}
                            >
                                <IconSymbol
                                    name={item.icon as any}
                                    size={20}
                                    color={isActive ? '#6366f1' : '#6E6E80'}
                                />
                                <Text className={`font-semibold ${isActive ? 'text-chatgpt-text dark:text-dark-text' : 'text-chatgpt-secondary dark:text-dark-secondary'}`}>
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>

            <View className="mt-auto pt-6 border-t border-chatgpt-border dark:border-dark-border">
                <TouchableOpacity
                    className="flex-row items-center gap-3 px-4 py-3 rounded-xl bg-chatgpt-indigo/10 mb-4"
                    onPress={handleUpgrade}
                >
                    <View className="w-8 h-8 rounded-full bg-chatgpt-indigo items-center justify-center">
                        <Text className="text-white text-xs font-bold">UP</Text>
                    </View>
                    <View>
                        <Text className="text-xs font-bold text-chatgpt-indigo">Upgrade to Pro</Text>
                        <Text className="text-[10px] text-chatgpt-secondary">Get unlimited shadow credits</Text>
                    </View>
                </TouchableOpacity>

                <TouchableOpacity className="flex-row items-center gap-3 px-4 py-3">
                    <View className="w-8 h-8 rounded-full bg-slate-200 dark:bg-white/10 items-center justify-center overflow-hidden">
                        <IconSymbol name="person.fill" size={16} color="#6E6E80" />
                    </View>
                    <Text className="font-semibold text-chatgpt-text dark:text-dark-text">Guest User</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
