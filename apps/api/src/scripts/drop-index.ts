import mongoose from 'mongoose';
import * as dotenv from 'dotenv';

import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function fix() {
  try {
    console.log('Connecting to', process.env.MONGODB_URI);
    await mongoose.connect(process.env.MONGODB_URI as string);
    console.log('Connected to DB');
    const collection = mongoose.connection.collection('users');
    
    // First let's check what indexes exist
    const indexes = await collection.indexes();
    console.log('Current indexes on users collection:');
    console.log(indexes.map(i => i.name));

    // Try dropping firebaseUid_1
    try {
      await collection.dropIndex('firebaseUid_1');
      console.log('Successfully dropped firebaseUid_1 index');
    } catch (e: any) {
      console.log('Could not drop firebaseUid_1 index:', e.message);
    }
  } catch (err: any) {
    console.error('Error:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected');
  }
}

fix();
