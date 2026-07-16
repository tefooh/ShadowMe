import { initializeApp } from 'firebase/app';
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendPasswordResetEmail,
    updateProfile,
    //@ts-ignore
    onAuthStateChanged,
    User,
    getIdToken
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { API_BASE } from './config';

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyCBIcbPW88ZW38tX4jAEmIOOOPPSRXqjX0',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'shadowmeai.firebaseapp.com',
    databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || 'https://shadowmeai-default-rtdb.firebaseio.com',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'shadowmeai',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'shadowmeai.firebasestorage.app',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '371592842102',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:371592842102:web:84da9a83528188c112c857',
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-8DJEBQP6W2',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
const provider = new GoogleAuthProvider();

export async function signInWithGoogle() {
    // Mobile check would go here, but for web it's popup
    const result = await signInWithPopup(auth, provider);
    if (result.user) {
        await createUserProfile(result.user);
    }
    return result;
}

export async function signInWithEmail(email: string, password: string) {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result;
}

export async function signUpWithEmail(email: string, password: string, displayName: string) {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    if (result.user) {
        if (displayName) {
            try {
                await updateProfile(result.user, { displayName });
            } catch (e) {
                console.error('Error updating profile displayName:', e);
            }
        }
        await createUserProfile(result.user, 'email', displayName);
    }
    return result;
}

export async function resetPassword(email: string) {
    await sendPasswordResetEmail(auth, email);
    return true;
}

export async function logout() {
    return await signOut(auth);
}

export function getCurrentUser() {
    return auth.currentUser;
}

export async function getFirebaseToken() {
    const user = auth.currentUser;
    if (user) {
        try {
            return await user.getIdToken(true);
        } catch (error) {
            console.error('Error getting Firebase token:', error);
            return null;
        }
    }
    return null;
}

export async function createUserProfile(user: User, providerType = 'google', overriddenDisplayName: string | null = null) {
    const token = await user.getIdToken();
    try {
        const response = await fetch(`${API_BASE}/users/profile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                uid: user.uid,
                email: user.email,
                displayName: overriddenDisplayName || user.displayName,
                photoURL: user.photoURL,
                provider: providerType
            })
        });

        if (!response.ok) {
            console.error('Failed to create user profile:', await response.text());
        }
    } catch (error) {
        console.error('Error creating user profile:', error);
    }
}
