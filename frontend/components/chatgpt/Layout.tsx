import React, { useState } from 'react';
import { View, useWindowDimensions, SafeAreaView, Platform, TouchableOpacity, Text } from 'react-native';
import { Sidebar } from './Sidebar';
import { IconSymbol } from '../ui/icon-symbol';

export function Layout({ children, title }: { children: React.ReactNode; title?: string }) {
    const { width } = useWindowDimensions();
    const isDesktop = width > 1024;
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <View className="flex-1 bg-chatgpt-bg dark:bg-dark-bg flex-row">
            {isDesktop && <Sidebar />}

            <SafeAreaView className="flex-1">
                {/* Mobile Header */}
                {!isDesktop && (
                    <View className="flex-row items-center justify-between px-6 py-4 border-b border-chatgpt-border dark:border-dark-border">
                        <TouchableOpacity onPress={() => setSidebarOpen(true)}>
                            <IconSymbol name="line.3.horizontal" size={24} color="#0D0D0D" />
                        </TouchableOpacity>
                        <Text className="font-bold text-lg dark:text-dark-text">{title || 'ShadowMe'}</Text>
                        <View className="w-6" />
                    </View>
                )}

                <View className="flex-1">
                    {children}
                </View>

                {/* Mobile Sidebar Modal Replacement (Simple View Overlay) */}
                {!isDesktop && sidebarOpen && (
                    <View className="absolute inset-0 z-50 flex-row">
                        <Sidebar onClose={() => setSidebarOpen(false)} />
                        <TouchableOpacity
                            className="flex-1 bg-black/20"
                            activeOpacity={1}
                            onPress={() => setSidebarOpen(false)}
                        />
                    </View>
                )}
            </SafeAreaView>
        </View>
    );
}
