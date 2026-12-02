/* Jesus Youth · Pazhassi Raja College · Christmas 2026
   Firebase project: jyprcini
   The web API key is not a secret — access is enforced by firestore.rules.
*/
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCbuwdInoxFvXw9jqwso33thSfbpUJekws',
  authDomain: 'jyprcini.firebaseapp.com',
  databaseURL: 'https://jyprcini-default-rtdb.firebaseio.com',
  projectId: 'jyprcini',
  storageBucket: 'jyprcini.firebasestorage.app',
  messagingSenderId: '484096616943',
  appId: '1:484096616943:web:6d19f47ab8cf4dd9deae1a',
  measurementId: 'G-76VY8FF8KZ'
};

/* Free Web Push certificate key from Firebase Console -> Project Settings ->
   Cloud Messaging -> Web Push certificates -> Generate key pair. */
window.FIREBASE_VAPID_KEY = window.FIREBASE_VAPID_KEY || '';
