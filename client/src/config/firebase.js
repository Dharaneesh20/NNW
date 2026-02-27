import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase — gracefully fall back when keys are missing (e.g. CI / first boot)
let app, auth, googleProvider;
try {
  if (!firebaseConfig.apiKey) throw new Error('Firebase API key not set');
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
} catch (e) {
  console.warn('Firebase not configured — Google login disabled:', e.message);
  // Provide dummy stubs so the rest of the app still imports without crashing
  auth = {
    onAuthStateChanged: (_cb) => () => {},
    currentUser: null,
  };
  googleProvider = null;
}

export { auth, googleProvider };
export default app;
