import React from 'react';
import { View, TextInput, Text, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
    containerStyle?: string;
}

export function Input({ label, error, containerStyle, ...props }: InputProps) {
    return (
        <View className={`w-full mb-4 ${containerStyle}`}>
            {label && (
                <Text className="text-label mb-2 px-1">{label}</Text>
            )}
            <TextInput
                placeholderTextColor="#ACACBE"
                className="input-chatgpt h-[52px]"
                {...props}
            />
            {error && (
                <Text className="text-red-500 text-xs mt-1 px-1 font-semibold">{error}</Text>
            )}
        </View>
    );
}
