import axios from 'axios';
import { API_BASE } from '../lib/config';
import { getFirebaseToken } from '../lib/firebase';

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(async (config) => {
    try {
        const token = await getFirebaseToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    } catch (error) {
        console.error("Error getting token for API request", error);
    }
    return config;
});

api.interceptors.response.use(
    (response) => {
        if (response.data && typeof response.data === 'object' && 'ok' in response.data) {
            if (response.data.ok) {
                response.data = response.data.data;
            } else {
                const msg = response.data.error || "Operation failed";
                const err = new Error(msg) as any;
                err.friendlyMessage = msg;
                return Promise.reject(err);
            }
        }
        return response;
    },
    (error) => {
        const message = error.response?.data?.detail || error.response?.data?.error || error.message || "An unexpected error occurred";
        error.friendlyMessage = message;
        return Promise.reject(error);
    }
);

export default api;
