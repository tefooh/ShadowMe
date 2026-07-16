export const getFriendlyErrorMessage = (errorCode: string): string => {
    switch (errorCode) {
        case 'auth/user-not-found':
            return "We couldn't find an account with that email. Maybe try signing up?"
        case 'auth/wrong-password':
            return "That password doesn't seem right. Please double-check it."
        case 'auth/email-already-in-use':
            return "This email is already registered. Try signing in instead!"
        case 'auth/weak-password':
            return "Your password should be at least 6 characters long for better security."
        case 'auth/invalid-email':
            return "That email address doesn't look quite right. Please check the format."
        case 'auth/too-many-requests':
            return "Too many failed attempts. Please try again in a few minutes."
        case 'auth/user-disabled':
            return "This account has been disabled. Please contact support."
        case 'auth/network-request-failed':
            return "Network error. Please check your internet connection."
        case 'auth/popup-closed-by-user':
            return "The sign-in popup was closed. Please try again if you'd like to sign in."
        case 'auth/operation-not-allowed':
            return "Email/Password sign-in is not enabled. Please contact the administrator."
        case 'auth/invalid-credential':
            return "The email or password you entered is incorrect. Please try again."
        case 'auth/missing-password':
            return "Please enter a password to continue."
        case 'auth/requires-recent-login':
            return "This action requires you to sign in again for security."
        default:
            return "Oops! Something went wrong. Please try again."
    }
}

export function getYouTubeVideoId(url: string): string | null {
    try {
        if (!url) return null;
        // In React Native, URL polyfill might be needed or use simple regex
        const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
        const match = url.match(regex);
        return match ? match[1] : null;
    } catch (e) { return null }
}
