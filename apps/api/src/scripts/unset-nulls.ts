import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import path from 'path';

// Load env from api folder
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function fix() {
  try {
    console.log('Connecting to', process.env.MONGODB_URI);
    await mongoose.connect(process.env.MONGODB_URI as string);
    console.log('Connected to DB');
    const collection = mongoose.connection.collection('users');
    
    const result = await collection.updateMany(
      { firebaseUid: null },
      { $unset: { firebaseUid: "" } }
    );
    console.log(`Unset firebaseUid for ${result.modifiedCount} documents that had it as null.`);

    const result2 = await collection.updateMany(
      { googleId: null },
      { $unset: { googleId: "" } }
    );
    console.log(`Unset googleId for ${result2.modifiedCount} documents that had it as null.`);

  } catch (err: any) {
    console.error('Error:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected');
  }
}

fix();
