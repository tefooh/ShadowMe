import React from 'react';

export default function RecordingVisualizer({ isRecording }) {
    if (!isRecording) return null;

    return (
        <div className="flex items-center justify-center gap-1 h-6">
            {[...Array(5)].map((_, i) => (
                <div
                    key={i}
                    className="w-1 bg-red-500 rounded-full animate-wave"
                    style={{
                        animationDelay: `${i * 0.1}s`,
                        height: '20%'
                    }}
                />
            ))}
        </div>
    );
}
