import { infrai } from "./infrai_storage.js";

export const PHOTO_BUCKET = process.env.PHOTO_BUCKET ?? "field-service-assets";

await infrai.storage.bucket.create(PHOTO_BUCKET);
console.log(`Bucket ready: ${PHOTO_BUCKET}`);
