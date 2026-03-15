// Firebase Configuration
// Replace with your own Firebase project credentials
const FIREBASE_CONFIG = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
    projectId: "YOUR_PROJECT",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Room code generation
function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

// Available roles
const MULTIPLAYER_ROLES = ['sales', 'production', 'purchasing', 'logistics'];

const ROLE_LABELS = {
    sales: { name: 'Sales', icon: '📊', color: 'green' },
    production: { name: 'Production', icon: '🏭', color: 'purple' },
    purchasing: { name: 'Purchasing', icon: '🛒', color: 'orange' },
    logistics: { name: 'Logistics', icon: '🚚', color: 'blue' }
};

// Initialize Firebase if credentials are configured
try {
    if (typeof firebase !== 'undefined' && FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY') {
        firebase.initializeApp(FIREBASE_CONFIG);
        console.log('Firebase initialized successfully');
    }
} catch (e) {
    console.warn('Firebase initialization skipped:', e.message);
}
