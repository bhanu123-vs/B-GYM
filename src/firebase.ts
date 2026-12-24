import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import defaultConfig from '../firebase-applet-config.json';

const env = import.meta.env;
const hasEnvFirebase = Boolean(
  env.VITE_FIREBASE_API_KEY &&
    env.VITE_FIREBASE_AUTH_DOMAIN &&
    env.VITE_FIREBASE_PROJECT_ID &&
    env.VITE_FIREBASE_APP_ID
);

const firebaseConfig = hasEnvFirebase
  ? {
      apiKey: env.VITE_FIREBASE_API_KEY as string,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string,
      projectId: env.VITE_FIREBASE_PROJECT_ID as string,
      storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET as string) || `${env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`,
      messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || '',
      appId: env.VITE_FIREBASE_APP_ID as string,
      measurementId: (env.VITE_FIREBASE_MEASUREMENT_ID as string) || undefined,
    }
  : defaultConfig;

const resolvedDatabaseId = hasEnvFirebase
  ? ((env.VITE_FIREBASE_DATABASE_ID as string | undefined) || '').trim()
  : (defaultConfig.firestoreDatabaseId || '').trim();

const app = initializeApp(firebaseConfig);
function createFirestoreDb(): Firestore {
  const settings = { experimentalAutoDetectLongPolling: true };
  try {
    return resolvedDatabaseId && resolvedDatabaseId !== '(default)'
      ? initializeFirestore(app, settings, resolvedDatabaseId)
      : initializeFirestore(app, settings);
  } catch {
    return resolvedDatabaseId && resolvedDatabaseId !== '(default)'
      ? getFirestore(app, resolvedDatabaseId)
      : getFirestore(app);
  }
}

export const db = createFirestoreDb();
export const activeFirebaseProjectId = firebaseConfig.projectId;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');

  switch (code) {
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing sign-in.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was interrupted. Please click the button once and complete the popup.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Sign-in is blocked because "${host}" is not listed under Firebase Authentication Authorized Domains.`;
    }
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method). Enable Email/Password or Google to continue.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please double-check your details or use Forgot Password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Switch to Sign In or use Forgot Password.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters; 8+ with numbers recommended).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again, or reset your password.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before completing this action.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to authentication. Check your connection and retry.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email under a different sign-in method. Try signing in with Google instead.';
    case 'auth/user-disabled':
      return 'This account has been disabled in Firebase Authentication.';
    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return 'Your browser environment blocked sign-in storage. Enable third-party cookies/storage or open the app in a standalone tab.';
    default:
      if (rawMessage.includes('auth/popup-blocked')) {
        return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
      }
      if (rawMessage.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        return `Sign-in is blocked because "${host}" is not listed under Firebase Authentication Authorized Domains.`;
      }
      if (rawMessage.includes('auth/operation-not-allowed')) {
        return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method).';
      }
      return rawMessage || 'Sign-in could not be completed. Please try again.';
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isOfflineError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error || '');
  return message.toLowerCase().includes('the client is offline');
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      if (isOfflineError(error)) {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          continue;
        }
        console.warn(
          'Firestore connectivity check could not reach the server while offline. Data will sync automatically once connected.'
        );
        return false;
      }
      // Permission denied on nonexistent test doc still proves online connectivity
      return true;
    }
  }
  return false;
}

if (typeof window !== 'undefined') {
  void testFirestoreConnection();
}
