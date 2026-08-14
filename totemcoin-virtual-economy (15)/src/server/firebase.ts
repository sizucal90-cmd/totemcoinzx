import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  writeBatch,
  Firestore
} from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

let firebaseApp: any = null;
let firestoreDb: Firestore | null = null;

try {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const rawConfig = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(rawConfig);
    
    if (config && config.projectId) {
      firebaseApp = getApps().length === 0 ? initializeApp(config) : getApp();
      firestoreDb = config.firestoreDatabaseId
        ? getFirestore(firebaseApp, config.firestoreDatabaseId)
        : getFirestore(firebaseApp);
      console.log('✅ Firebase Firestore connected successfully. Database ID:', config.firestoreDatabaseId || 'default');
    }
  }
} catch (err) {
  console.error('❌ Failed to initialize Firebase Firestore:', err);
}

export { firestoreDb, doc, getDoc, setDoc, collection, getDocs, writeBatch };
