// Firebase configuration for Label & Co. multiplayer
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyA02KuyN4ZQ3WB-uRsl7hE7B-fZR5Rj5Yk",
    authDomain: "label-and-co.firebaseapp.com",
    projectId: "label-and-co",
    storageBucket: "label-and-co.firebasestorage.app",
    messagingSenderId: "271359598357",
    appId: "1:271359598357:web:b32e4133a31bd9b99b931c"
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
