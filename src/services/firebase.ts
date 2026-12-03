import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import type { Booking, ParkingListing, PaymentRecord, UserProfile } from '../types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch {
    app = null;
    auth = null;
    db = null;
  }
}

export const firebaseAuth = auth;
export const firebaseDb = db;

export async function signInWithGoogleFirebase() {
  if (!auth) return null;
  const provider = new GoogleAuthProvider();
  const res = await signInWithPopup(auth, provider);
  return res.user;
}

export async function signInWithEmailFirebase(email: string, password: string) {
  if (!auth) return null;
  const res = await signInWithEmailAndPassword(auth, email, password);
  return res.user;
}

export async function registerWithEmailFirebase(email: string, password: string) {
  if (!auth) return null;
  const res = await createUserWithEmailAndPassword(auth, email, password);
  return res.user;
}

export async function signOutFirebase() {
  if (!auth) return;
  await signOut(auth);
}

export async function syncProfileToFirestore(profile: UserProfile) {
  if (!db) return;
  await setDoc(doc(db, 'users', profile.uid), profile, { merge: true });
}

export async function syncListingToFirestore(listing: ParkingListing) {
  if (!db) return;
  await setDoc(doc(db, 'listings', listing.id), listing, { merge: true });
}

export async function syncBookingToFirestore(booking: Booking) {
  if (!db) return;
  await setDoc(doc(db, 'bookings', booking.id), booking, { merge: true });
}

export async function syncPaymentToFirestore(payment: PaymentRecord) {
  if (!db) return;
  await setDoc(doc(db, 'payments', payment.id), payment, { merge: true });
}
