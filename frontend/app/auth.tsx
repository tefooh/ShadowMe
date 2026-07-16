import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { signInWithEmail, signUpWithEmail, resetPassword, signInWithGoogle } from '@/lib/firebase';
import { getFriendlyErrorMessage } from '@/lib/utils';
import { Button } from '@/components/chatgpt/Button';
import { Input } from '@/components/chatgpt/Input';

export default function AuthScreen() {
    const router = useRouter();
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAuth = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please enter both email and password.');
            return;
        }

        setLoading(true);
        try {
            if (isSignUp) {
                if (!displayName) {
                    Alert.alert('Error', 'Please enter your full name.');
                    setLoading(false);
                    return;
                }
                await signUpWithEmail(email, password, displayName);
            } else {
                await signInWithEmail(email, password);
            }
            router.replace('/');
        } catch (error: any) {
            Alert.alert('Auth Error', getFriendlyErrorMessage(error.code));
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setLoading(true);
        try {
            await signInWithGoogle();
            router.replace('/');
        } catch (error: any) {
            Alert.alert('Google Auth Error', getFriendlyErrorMessage(error.code));
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        if (!email) {
            Alert.alert('Reset Password', 'Please enter your email address first.');
            return;
        }
        try {
            await resetPassword(email);
            Alert.alert('Success', 'Password reset email sent!');
        } catch (error: any) {
            Alert.alert('Error', getFriendlyErrorMessage(error.code));
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 bg-white dark:bg-slate-950"
        >
            <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="px-8 pt-20">
                <View className="max-w-md mx-auto w-full">
                    <View className="mb-12 items-center">
                        <View className="w-16 h-16 rounded-3xl bg-slate-900 items-center justify-center mb-6">
                            <Text className="text-white text-3xl font-bold">S</Text>
                        </View>
                        <Text className="text-3xl font-black text-slate-900 dark:text-white mb-2">
                            {isSignUp ? 'Create Account' : 'Welcome Back'}
                        </Text>
                        <Text className="text-slate-500 text-center font-medium">
                            {isSignUp ? 'Join the community of fluent speakers.' : 'Master the flow of natural speech.'}
                        </Text>
                    </View>

                    {isSignUp && (
                        <Input
                            label="Full Name"
                            placeholder="John Doe"
                            value={displayName}
                            onChangeText={setDisplayName}
                            autoCapitalize="words"
                        />
                    )}

                    <Input
                        label="Email Address"
                        placeholder="name@example.com"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <View className="mb-6">
                        <View className="flex-row justify-between pr-1 mb-2">
                            <Text className="text-label">Password</Text>
                            {!isSignUp && (
                                <TouchableOpacity onPress={handleForgotPassword}>
                                    <Text className="text-chatgpt-indigo text-xs font-bold uppercase">Forgot?</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        <Input
                            placeholder="••••••••"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            autoCapitalize="none"
                            containerStyle="mb-0"
                        />
                    </View>

                    <Button
                        title={isSignUp ? 'Create Free Account' : 'Sign In'}
                        onPress={handleAuth}
                        loading={loading}
                        style={{ marginBottom: 24 }}
                    />

                    <View className="flex-row items-center justify-center mb-12">
                        <View className="flex-1 h-[1px] bg-slate-100 dark:bg-white/10" />
                        <Text className="mx-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">OR</Text>
                        <View className="flex-1 h-[1px] bg-slate-100 dark:bg-white/10" />
                    </View>

                    <Button
                        title="Continue with Google"
                        onPress={handleGoogleSignIn}
                        variant="secondary"
                        style={{ marginBottom: 16 }}
                        loading={loading}
                    />

                    <TouchableOpacity
                        onPress={() => router.replace('/')}
                        className="items-center mb-8"
                    >
                        <Text className="text-slate-400 font-bold uppercase tracking-widest text-xs">Continue as Guest</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => setIsSignUp(!isSignUp)}
                        className="items-center"
                    >
                        <Text className="text-slate-500 font-medium">
                            {isSignUp ? 'Already have an account? ' : 'New to ShadowMe? '}
                            <Text className="text-slate-900 dark:text-white font-black">{isSignUp ? 'Sign In' : 'Create Free Account'}</Text>
                        </Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
