#!/usr/bin/env node
/**
 * Setup script: creates PostgreSQL user, database, and runs Prisma db push
 */

const { Client } = require('pg');

async function setupDatabase() {
  // Try connecting to postgres with minimal auth (local dev setup often uses trust)
  const adminClient = new Client({
    user: 'postgres',
    password: '',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
  });

  try {
    console.log('Connecting to PostgreSQL as admin...');
    await adminClient.connect();
    console.log('✓ Connected to PostgreSQL');

    // Create the appuser if it doesn't exist
    console.log('Creating user "appuser"...');
    try {
      await adminClient.query("CREATE USER appuser WITH ENCRYPTED PASSWORD 'apppassword';");
      console.log('✓ User "appuser" created');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('⚠ User "appuser" already exists');
      } else {
        throw err;
      }
    }

    // Create the userdb database if it doesn't exist
    console.log('Creating database "userdb"...');
    try {
      await adminClient.query('CREATE DATABASE userdb OWNER appuser;');
      console.log('✓ Database "userdb" created');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('⚠ Database "userdb" already exists');
      } else {
        throw err;
      }
    }

    // Grant all privileges on the database
    console.log('Granting privileges to "appuser"...');
    await adminClient.query('GRANT ALL PRIVILEGES ON DATABASE userdb TO appuser;');
    console.log('✓ Privileges granted');

    await adminClient.end();
    console.log('\n✓ Database setup complete!\n');

    // Update .env
    console.log('Updating .env with valid DATABASE_URL...');
    const fs = require('fs');
    const envPath = './  .env';
    const newEnv = 'DATABASE_URL="postgresql://appuser:apppassword@localhost:5432/userdb"\n';
    fs.writeFileSync(envPath, newEnv);
    console.log('✓ .env updated\n');

    // Now run prisma generate and db push
    console.log('Running: npx prisma generate...');
    const { execSync } = require('child_process');
    try {
      execSync('npx prisma generate', { stdio: 'inherit' });
      console.log('✓ Prisma client generated\n');
    } catch (err) {
      console.error('✗ Prisma generate failed:', err.message);
      process.exit(1);
    }

    console.log('Running: npx prisma db push...');
    try {
      execSync('npx prisma db push', { stdio: 'inherit' });
      console.log('\n✓ Prisma schema pushed to database\n');
    } catch (err) {
      console.error('✗ Prisma db push failed:', err.message);
      process.exit(1);
    }

    console.log('='.repeat(50));
    console.log('✓ ALL DONE! User table created in PostgreSQL.');
    console.log('='.repeat(50));
    console.log('\nNext steps:');
    console.log('1. Restart your Next.js dev server: npm run dev');
    console.log('2. Test the register page at http://localhost:3000/register');
    console.log('3. View data with: npx prisma studio');

  } catch (err) {
    console.error('✗ Error during setup:', err.message);
    process.exit(1);
  }
}

setupDatabase();
