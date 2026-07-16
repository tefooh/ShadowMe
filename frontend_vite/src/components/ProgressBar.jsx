import React from 'react';
import { motion } from 'framer-motion';

export default function ProgressBar({ progress, indeterminate = false, className = '' }) {
    return (
        <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}>
            {indeterminate ? (
                <motion.div
                    className="h-full bg-indigo-500"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{
                        repeat: Infinity,
                        duration: 1.5,
                        ease: "linear"
                    }}
                    style={{ width: '50%' }}
                />
            ) : (
                <motion.div
                    className="h-full bg-indigo-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                />
            )}
        </div>
    );
}
