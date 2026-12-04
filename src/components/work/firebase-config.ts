// Firebase web app settings for Tech Faculty Work push notifications. These are public values
// (like the Supabase publishable key): Firebase web app "Tech Faculty Work" in project tech-faculty.
export const FIREBASE_WEB: null | {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  messagingSenderId: string;
  appId: string;
} = {
  apiKey: "AIzaSyDSbxr_oGdmNtVQkkneJLWUEgU8B_HMSu0",
  authDomain: "tech-faculty.firebaseapp.com",
  projectId: "tech-faculty",
  messagingSenderId: "483669833971",
  appId: "1:483669833971:web:89584e64cb749f33051f86",
};

/** Optional Web Push certificate key from Firebase (Cloud Messaging); Firebase's default key is used when empty. */
export const FIREBASE_VAPID_KEY =
  "BFIZK_Jo6dw6s6_AGQNzPyJunMIXwn3gvEJnII2Roi84JQ-IL-enqhZI-7WPFEnMC-4BpKMXXsB4ELLRSp8Nm3A";
