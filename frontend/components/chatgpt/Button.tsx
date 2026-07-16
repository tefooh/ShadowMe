import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';

interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    loading?: boolean;
    disabled?: boolean;
    style?: ViewStyle;
    textStyle?: TextStyle;
    icon?: React.ReactNode;
}

export function Button({
    title,
    onPress,
    variant = 'primary',
    loading = false,
    disabled = false,
    style,
    textStyle,
    icon
}: ButtonProps) {
    const getVariantStyles = () => {
        switch (variant) {
            case 'primary':
                return 'bg-chatgpt-indigo dark:bg-chatgpt-indigo';
            case 'secondary':
                return 'bg-white dark:bg-white/5 border border-chatgpt-border dark:border-dark-border';
            case 'ghost':
                return 'bg-transparent';
            case 'danger':
                return 'bg-red-500';
            default:
                return 'bg-chatgpt-indigo';
        }
    };

    const getTextColorStyles = () => {
        switch (variant) {
            case 'primary':
            case 'danger':
                return 'text-white';
            case 'secondary':
                return 'text-chatgpt-text dark:text-dark-text';
            case 'ghost':
                return 'text-chatgpt-secondary dark:text-dark-secondary';
            default:
                return 'text-white';
        }
    };

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            disabled={disabled || loading}
            onPress={onPress}
            className={`flex-row items-center justify-center rounded-2xl px-6 py-4 ${getVariantStyles()} ${disabled ? 'opacity-50' : ''} ${style}`}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? 'white' : '#6366f1'} />
            ) : (
                <>
                    {icon}
                    <Text className={`font-bold text-center ${icon ? 'ml-2' : ''} ${getTextColorStyles()} ${textStyle}`}>
                        {title}
                    </Text>
                </>
            )}
        </TouchableOpacity>
    );
}
