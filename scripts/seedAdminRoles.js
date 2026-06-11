// scripts/seedAdminRoles.js
//
// Run once to seed the three admin config documents Firestore needs.
// Usage: node scripts/seedAdminRoles.js
//
// Requires serviceAccountKey.json in the project root.
// Download it from Firebase Console → Project Settings → Service Accounts.

const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function seedAdminData() {
  try {
    // ── 1. config/adminRoles ───────────────────────────────────────────────
    // This is what AdminAuthModal reads to show the role picker.
    // AdminRoleManager reads + writes this document to manage roles.
    await db.collection('config').doc('adminRoles').set({
      roles: [
        {
          id: 'admin',
          label: 'Admin',
          designation: 'Owner',
          password: 'admin123',   // ← change this after first login
        },
      ],
    });

    // ── 2. config/adminMaster ─────────────────────────────────────────────
    // Master password for the AdminRoleManager lock screen only.
    // Shape must be { password: string } — nothing else.
    await db.collection('config').doc('adminMaster').set({
      password: 'master2024',     // ← change this after first login
    });

    // ── 3. config/changeLog ───────────────────────────────────────────────
    // AdminRoleManager appends to this on every role action.
    // Must exist as an empty document first or the first read throws.
    await db.collection('config').doc('changeLog').set({
      entries: [],
    });

    console.log('');
    console.log('✅  All admin config documents seeded:');
    console.log('    → config/adminRoles    (role picker + AdminRoleManager)');
    console.log('    → config/adminMaster   (AdminRoleManager lock screen)');
    console.log('    → config/changeLog     (audit log)');
    console.log('');
    console.log('⚠️   Change the default passwords before sharing the app.');
    console.log('');
    process.exit(0);
  } catch (error) {
    console.error('❌  Seeding failed:', error);
    process.exit(1);
  }
}

seedAdminData();