import axios from 'axios'
import { API_BASE } from '../lib/config'
import { getFirebaseToken } from '../lib/firebase'

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Request interceptor to add token
api.interceptors.request.use(async (config) => {
    try {
        const token = await getFirebaseToken()
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        } else {
            // For dev/mock purposes or public routes
            // config.headers.Authorization = 'Bearer mock_token' // Optional: if backend accepts mock
        }
    } catch (error) {
        console.error("Error getting token for API request", error)
    }
    return config
})

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => {
        // Unwrap standardized API response { ok: true, data: ... }
        if (response.data && typeof response.data === 'object' && 'ok' in response.data) {
            if (response.data.ok) {
                response.data = response.data.data
            } else {
                const msg = response.data.error || "Operation failed"
                const err = new Error(msg)
                err.friendlyMessage = msg
                return Promise.reject(err)
            }
        }
        return response
    },
    (error) => {
        // Extract friendly error message
        const message = error.response?.data?.detail || error.response?.data?.error || error.message || "An unexpected error occurred"
        // We attach the parsed message to the error object for easier handling in components
        error.friendlyMessage = message
        return Promise.reject(error)
    }
)

export default api
