export class StorageService {
  private static get config() {
    return {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
    };
  }

  static async uploadFile(fileBuffer: Buffer, fileName: string): Promise<string> {
    console.log(`[StorageService] Uploading file: ${fileName}`);
    // Mock URL returned
    return `https://res.cloudinary.com/mock_cloud/image/upload/v12345/${fileName}`;
  }
}
