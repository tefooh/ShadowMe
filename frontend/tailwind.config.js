/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
    presets: [require("nativewind/preset")],
    theme: {
        extend: {
            colors: {
                chatgpt: {
                    bg: '#FFFFFF',
                    sidebar: '#F9F9F9',
                    border: '#E5E5E5',
                    text: '#0D0D0D',
                    secondary: '#6E6E80',
                    accent: '#10A37F', // ChatGPT green
                    indigo: '#6366f1',
                },
                dark: {
                    bg: '#171717',
                    sidebar: '#212121',
                    border: '#303030',
                    text: '#ECECF1',
                    secondary: '#ACACBE',
                }
            },
            fontFamily: {
                sans: ['"Outfit"', 'system-ui', 'sans-serif'],
            },
            spacing: {
                'scale-xs': '4px',
                'scale-sm': '8px',
                'scale-md': '12px',
                'scale-lg': '16px',
                'scale-xl': '24px',
                'scale-2xl': '32px',
            }
        },
    },
    plugins: [],
}
