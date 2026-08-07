import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, 
    signInWithPopup, 
    GoogleAuthProvider, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    sendPasswordResetEmail,
    updateProfile,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Ensure config exists in global window scope or inject generic placeholder if dev
const firebaseConfig = {
    apiKey: window.FIREBASE_API_KEY || 'AIzaSyAKchV9-hAS-ErZ_ZkolCdY0862dZIu6Rg',
    authDomain: window.FIREBASE_AUTH_DOMAIN || 'sjglp-2805c.firebaseapp.com',
    projectId: window.FIREBASE_PROJECT_ID || 'sjglp-2805c'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

async function createServerSession(idToken, additionalData = {}) {
    const response = await fetch('/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, ...additionalData })
    });
    const data = await response.json();
    if (response.ok && data.success) {
        window.location.href = data.redirectUrl || `/${data.user.role}/dashboard`;
    } else {
        throw new Error(data.error || 'Authentication failed on server.');
    }
}

function handleFirebaseError(error) {
    console.error('Firebase Auth Error:', error);
    if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        return 'Invalid email or password.';
    } else if (error.code === 'auth/email-already-in-use') {
        return 'An account already exists with this email.';
    } else if (error.code === 'auth/weak-password') {
        return 'Password does not meet the required strength.';
    } else if (error.code === 'auth/popup-closed-by-user') {
        return null; // Ignore closed popup silently
    } else if (error.code === 'auth/popup-blocked') {
        return 'Please allow popups for this site.';
    } else if (error.code === 'auth/too-many-requests') {
        return 'Too many attempts. Please try again later.';
    } else if (error.code === 'auth/user-disabled') {
        return 'Your account has been disabled.';
    }
    return error.message || 'Authentication error occurred.';
}

function showError(msg) {
    if (!msg) return;
    const errDiv = document.getElementById('auth-error');
    if (errDiv) {
        errDiv.textContent = msg;
        errDiv.style.display = 'block';
    } else {
        alert(msg);
    }
}

window.handleGoogleSignIn = async function(role = null) {
    try {
        const result = await signInWithPopup(auth, provider);
        const idToken = await result.user.getIdToken();
        await createServerSession(idToken, { requestedRole: role });
    } catch (error) {
        const msg = handleFirebaseError(error);
        if (msg) showError(msg);
    }
};

window.handleEmailLogin = async function(event) {
    event.preventDefault();
    const form = event.target;
    const email = form.email.value;
    const password = form.password.value;
    const rememberMe = form.rememberMe ? form.rememberMe.checked : false;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Signing in...';

    try {
        await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await userCredential.user.getIdToken();
        await createServerSession(idToken);
    } catch (error) {
        const msg = handleFirebaseError(error);
        if (msg) showError(msg);
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
};

window.handleEmailRegister = async function(event) {
    event.preventDefault();
    const form = event.target;
    const roleInput = document.getElementById('roleInput');
    const role = roleInput ? roleInput.value : 'student';
    
    // Extract dynamic fields based on role
    const prefix = role === 'student' ? 'student' : 'teacher';
    const email = document.getElementById(prefix + 'Email').value;
    const password = document.getElementById(prefix + 'Password').value;
    const name = document.getElementById(prefix + 'Name').value;
    
    if (role === 'student') {
        const conf = document.getElementById('studentConfirmPassword').value;
        if (password !== conf) {
            showError('Passwords do not match.');
            return;
        }
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Creating account...';

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        const idToken = await userCredential.user.getIdToken();
        
        // Collect extra teacher details if necessary
        const additionalData = { requestedRole: role, fullName: name };
        if (role === 'teacher') {
            additionalData.phone = document.getElementById('teacherPhone').value;
            additionalData.institution = document.getElementById('teacherInstitution').value;
            additionalData.qualification = document.getElementById('teacherQualification').value;
            additionalData.experience = document.getElementById('teacherExperience').value;
            additionalData.subjects = document.getElementById('teacherSubjects').value;
        }
        
        await createServerSession(idToken, additionalData);
    } catch (error) {
        const msg = handleFirebaseError(error);
        if (msg) showError(msg);
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
};

window.handleForgotPassword = async function(event) {
    event.preventDefault();
    const form = event.target;
    const email = form.email.value;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    // Disable button and show loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Sending reset link...';

    try {
        await sendPasswordResetEmail(auth, email);
        const successDiv = document.getElementById('auth-success');
        if (successDiv) {
            successDiv.textContent = 'Password reset instructions have been sent to your email.';
            successDiv.style.display = 'flex';
        } else {
            alert('Password reset instructions have been sent to your email.');
        }
    } catch (error) {
        console.error('Reset error:', error);
        // Generic success message to prevent enumeration
        const successDiv = document.getElementById('auth-success');
        if (successDiv) {
            successDiv.textContent = 'Password reset instructions have been sent to your email.';
            successDiv.style.display = 'flex';
        } else {
            alert('Password reset instructions have been sent to your email.');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
};
