import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyBecQpdGJR84IG5TFTN0uDP0RWsR2Vwhok',
  authDomain: 'withme-24-7.firebaseapp.com',
  projectId: 'withme-24-7',
  storageBucket: 'withme-24-7.firebasestorage.app',
  messagingSenderId: '678578687205',
  appId: '1:678578687205:web:7ecb8743958929de45180c',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;
