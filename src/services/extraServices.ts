import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  limit, 
  serverTimestamp,
  doc,
  setDoc,
  getDocs
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../lib/firebase';

export const statusService = {
  async uploadStatus(userId: string, content: string, file?: File) {
    let photoURL = '';
    if (file) {
      const storageRef = ref(storage, `statuses/${userId}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      photoURL = await getDownloadURL(storageRef);
    }
    await addDoc(collection(db, 'statuses'), {
      userId,
      content,
      photoURL,
      createdAt: serverTimestamp()
    });
  },

  listenStatuses(callback: (statuses: any[]) => void) {
    const q = query(collection(db, 'statuses'), orderBy('createdAt', 'desc'), limit(50));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }
};

export const discoveryService = {
  async getFeed() {
    const q = query(collection(db, 'discovery'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
};

export const fileService = {
  async uploadFile(file: File, path: string) {
    const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  }
}
