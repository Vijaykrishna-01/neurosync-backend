// create-admin.js - Run this once to create an admin
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    const password = await bcrypt.hash('admin123', 10);
    
    const admin = await prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {
        status: 'ACTIVE',
      },
      create: {
        name: 'Super Admin',
        email: 'admin@example.com',
        password: password,
        role: 'SUPERADMIN',
        status: 'ACTIVE',
        tokenVersion: 0,
      },
    });
    
    console.log('✅ Admin created successfully!');
    console.log('Email:', admin.email);
    console.log('Password: admin123');
    console.log('Role:', admin.role);
    console.log('Status:', admin.status);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();