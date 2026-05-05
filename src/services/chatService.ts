import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  getDocs,
  limit,
  Timestamp
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const userService = {
  async getProfile(uid: string) {
    try {
      const d = await getDoc(doc(db, 'users', uid));
      return d.exists() ? d.data() : null;
    } catch (e) { handleFirestoreError(e, OperationType.GET, `users/${uid}`); }
  },

  async updateProfile(uid: string, data: any) {
    try {
      await setDoc(doc(db, 'users', uid), { ...data, lastSeen: serverTimestamp() }, { merge: true });
    } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${uid}`); }
  },

  async searchUsers(searchTerm: string) {
    try {
      const q = query(collection(db, 'users'), limit(50));
      const snap = await getDocs(q);
      return snap.docs
        .map(d => d.data())
        .filter(u => u.displayName.toLowerCase().includes(searchTerm.toLowerCase()));
    } catch (e) { handleFirestoreError(e, OperationType.LIST, 'users'); }
  },

  async blockUser(myUid: string, targetUid: string) {
    try {
      const myProfile = await this.getProfile(myUid);
      const blocked = myProfile?.blockedUsers || [];
      if (!blocked.includes(targetUid)) {
        await updateDoc(doc(db, 'users', myUid), {
          blockedUsers: [...blocked, targetUid]
        });
      }
    } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${myUid}`); }
  }
};

export const chatService = {
  async getOrCreateDirectChat(uid1: string, uid2: string) {
    try {
      const chatID = [uid1, uid2].sort().join('_');
      const chatRef = doc(db, 'chats', chatID);
      const chatSnap = await getDoc(chatRef);
      
      if (!chatSnap.exists()) {
        const newChat = {
          id: chatID,
          type: 'direct',
          participants: [uid1, uid2],
          createdAt: serverTimestamp()
        };
        await setDoc(chatRef, newChat);
        return newChat;
      }
      return { id: chatSnap.id, ...chatSnap.data() };
    } catch (e) { handleFirestoreError(e, OperationType.WRITE, 'chats'); }
  },

  getMyChats(uid: string, callback: (chats: any[]) => void) {
    const q = query(collection(db, 'chats'), where('participants', 'array-contains', uid), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => handleFirestoreError(e, OperationType.LIST, 'chats'));
  },

  async sendMessage(chatId: string, senderId: string, encryptedData: { encryptedContent: string, encryptionIv: string }, type: string = 'text') {
    try {
      const msgData = {
        chatId,
        senderId,
        ...encryptedData,
        type,
        createdAt: serverTimestamp(),
        reactions: {}
      };
      await addDoc(collection(db, 'chats', chatId, 'messages'), msgData);
      await updateDoc(doc(db, 'chats', chatId), { lastMessage: msgData });
    } catch (e) { handleFirestoreError(e, OperationType.WRITE, `chats/${chatId}/messages`); }
  },

  listenMessages(chatId: string, callback: (messages: any[]) => void) {
    const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => handleFirestoreError(e, OperationType.LIST, `chats/${chatId}/messages`));
  },

  async toggleReaction(chatId: string, messageId: string, userId: string, emoji: string) {
    try {
      const msgRef = doc(db, 'chats', chatId, 'messages', messageId);
      const msgSnap = await getDoc(msgRef);
      if (!msgSnap.exists()) return;

      const data = msgSnap.data();
      const reactions = data.reactions || {};
      const currentEmojiUsers = reactions[emoji] || [];

      let updatedUsers = [];
      if (currentEmojiUsers.includes(userId)) {
        updatedUsers = currentEmojiUsers.filter((id: string) => id !== userId);
      } else {
        updatedUsers = [...currentEmojiUsers, userId];
      }

      const updatedReactions = { ...reactions };
      if (updatedUsers.length > 0) {
        updatedReactions[emoji] = updatedUsers;
      } else {
        delete updatedReactions[emoji];
      }

      await updateDoc(msgRef, { reactions: updatedReactions });
    } catch (e) { handleFirestoreError(e, OperationType.WRITE, `chats/${chatId}/messages/${messageId}`); }
  }
};
