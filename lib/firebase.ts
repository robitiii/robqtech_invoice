/**
 * Firebase Auth & Firestore configuration stub.
 * Drop your NEXT_PUBLIC_FIREBASE_* keys into .env.local to enable cloud sync.
 */

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export const firebaseConfig: FirebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

export interface SyncUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export async function signInWithGoogleStub(): Promise<{
  ok: boolean;
  user?: SyncUser;
  message: string;
}> {
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      message:
        "Firebase keys are not configured yet. Add NEXT_PUBLIC_FIREBASE_* variables to .env.local to enable Google Sign-In & Firestore sync.",
    };
  }
  // Ready for firebase/auth signInWithPopup(auth, new GoogleAuthProvider())
  return {
    ok: false,
    message: "Firebase SDK initialization ready.",
  };
}

export async function syncInvoiceToFirestoreStub(
  _uid: string,
  _invoiceId: string,
  _data: unknown
): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  // Ready for setDoc(doc(db, "users", uid, "invoices", invoiceId), data)
  return true;
}
