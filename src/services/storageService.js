import { storage } from "@/firebase";
import { ref as sRef, uploadBytes, getDownloadURL } from "firebase/storage";

// uploads profile image and returns URL
export async function uploadProfileImage(file, uid) {
  const clean = file.name.replace(/[^\w.\-]/g, "_").slice(-80);
  const path = `profiles/${uid}/${Date.now()}_${clean}`;
  const ref = sRef(storage, path);
  await uploadBytes(ref, file, { contentType: file.type });
  return await getDownloadURL(ref);
}
