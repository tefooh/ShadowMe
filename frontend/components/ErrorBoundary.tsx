import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
        };
    }

    static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            error,
            errorInfo: null,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
        this.setState({
            error,
            errorInfo,
        });
    }

    handleReset = () => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
        });
    };

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <View className="flex-1 bg-white dark:bg-slate-950 justify-center items-center p-8">
                    <View className="max-w-md w-full">
                        <View className="items-center mb-8">
                            <Text className="text-6xl mb-4">⚠️</Text>
                            <Text className="text-2xl font-black text-slate-900 dark:text-white mb-2">
                                Something went wrong
                            </Text>
                            <Text className="text-slate-500 text-center">
                                The app encountered an unexpected error. Don't worry, your data is safe.
                            </Text>
                        </View>

                        {__DEV__ && this.state.error && (
                            <ScrollView className="bg-slate-100 dark:bg-slate-900 rounded-2xl p-4 mb-6 max-h-64">
                                <Text className="font-mono text-xs text-red-600 dark:text-red-400 mb-2">
                                    {this.state.error.toString()}
                                </Text>
                                {this.state.errorInfo && (
                                    <Text className="font-mono text-xs text-slate-600 dark:text-slate-400">
                                        {this.state.errorInfo.componentStack}
                                    </Text>
                                )}
                            </ScrollView>
                        )}

                        <TouchableOpacity
                            onPress={this.handleReset}
                            className="bg-chatgpt-indigo py-4 rounded-2xl items-center mb-4"
                        >
                            <Text className="text-white font-bold text-lg">Try Again</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => {
                                // Reload the app
                                if (typeof window !== 'undefined') {
                                    window.location.reload();
                                }
                            }}
                            className="bg-slate-100 dark:bg-white/5 py-4 rounded-2xl items-center"
                        >
                            <Text className="text-slate-900 dark:text-white font-bold">Reload App</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            );
        }

        return this.props.children;
    }
}
