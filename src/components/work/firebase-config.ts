// Firebase web app settings for Tech Faculty Work push notifications. These are public values
// (like the Supabase publishable key). Until they are filled in, "Turn on notifications" still
// asks the browser for permission and says alerts will start once setup is finished.
export const FIREBASE_WEB: null | {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  messagingSenderId: string;
  appId: string;
} = null;

/** Optional Web Push certificate key from Firebase (Cloud Messaging); Firebase's default key is used when empty. */
export const FIREBASE_VAPID_KEY = "";
