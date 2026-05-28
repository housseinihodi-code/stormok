/**
 * Script de création des comptes administrateurs
 * Usage : node create-admins.js
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const ADMINS = [
  {
    email: 'superadmin@stormconnect.com',
    password: 'SuperAdmin123!',
    first_name: 'Super',
    last_name: 'Admin',
    gender: 'other',
    date_of_birth: new Date('1990-01-01'),
  },
  {
    email: 'admin@stormconnect.com',
    password: 'Admin123!',
    first_name: 'Admin',
    last_name: 'Principal',
    gender: 'male',
    date_of_birth: new Date('1988-05-15'),
  },
  {
    email: 'moderateur@stormconnect.com',
    password: 'Moderateur123!',
    first_name: 'Moderateur',
    last_name: 'StormConnect',
    gender: 'female',
    date_of_birth: new Date('1992-08-20'),
  },
];

async function createAdmins() {
  try {
    const User = require('./server/models/User');

    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/site_rencontre'
    );
    console.log('✅ Connecté à MongoDB\n');

    for (const admin of ADMINS) {
      const existing = await User.findOne({ email: admin.email });

      if (existing) {
        existing.role = 'admin';
        existing.is_active = true;
        existing.is_verified = true;
        existing.password_hash = await bcrypt.hash(admin.password, 12);
        await existing.save();
        console.log(`🔄 Mis à jour : ${admin.email}`);
      } else {
        await User.create({
          email: admin.email,
          password_hash: await bcrypt.hash(admin.password, 12),
          first_name: admin.first_name,
          last_name: admin.last_name,
          gender: admin.gender,
          date_of_birth: admin.date_of_birth,
          role: 'admin',
          is_active: true,
          is_verified: true,
          id_verification_status: 'verified',
          subscription_status: 'vip',
          gdpr_consent: true,
          gdpr_consent_date: new Date(),
        });
        console.log(`✅ Créé : ${admin.email}`);
      }
    }

    console.log(`
╔══════════════════════════════════════════════════════╗
║            COMPTES ADMINISTRATEURS                   ║
╠══════════════════════════════════════════════════════╣
║  superadmin@stormconnect.com  /  SuperAdmin123!      ║
║  admin@stormconnect.com       /  Admin123!           ║
║  moderateur@stormconnect.com  /  Moderateur123!      ║
╚══════════════════════════════════════════════════════╝
    `);

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur :', err.message);
    process.exit(1);
  }
}

createAdmins();
