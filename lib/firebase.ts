import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
            apiKey: "AIzaSyBqgNu6hNVRQxR5e-UW7N6qrKpcorT1vZc",
            authDomain:"noteflow-62028.firebaseapp.com",
            projectId: "noteflow-62028",
            storageBucket: "noteflow-62028.firebasestorage.app",
            messagingSenderId: "786580754255",
            appId: "1:786580754255:web:b562337ae572875a28bf3a"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)