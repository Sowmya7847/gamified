const { auth } = require('./config/firebase');

async function run() {
  try {
    const user = await auth.getUserByEmail('jeediguntasowmya@gmail.com');
    await auth.updateUser(user.uid, { password: 'password123' });
    console.log('Password reset successfully');
  } catch(e) {
    if (e.code === 'auth/user-not-found') {
      await auth.createUser({ email: 'jeediguntasowmya@gmail.com', password: 'password123' });
      console.log('User created successfully');
    } else {
      console.log('Error:', e);
    }
  }
}
run().then(() => process.exit(0));
