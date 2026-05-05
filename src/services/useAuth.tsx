import { useState, useEffect, createContext, useContext } from 'react';
import { 
  onAuthStateChanged, 
  User, 
  GoogleAuthProvider, 
  FacebookAuthProvider,
  OAuthProvider,
  signInWithPopup, 
  signOut 
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { userService } from './chatService';
import { initUserKeys } from './encryptionService';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  login: (providerName: 'google' | 'apple' | 'facebook' | 'microsoft') => Promise<void>;
  logout: () => Promise<void>;
  keys: { publicKey: CryptoKey; privateKey: CryptoKey; jwk: any } | null;
  loginLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [keys, setKeys] = useState<any>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      try {
        setUser(u);
        if (u) {
          const [p, userKeys] = await Promise.all([
            userService.getProfile(u.uid),
            initUserKeys(u.uid)
          ]);
          setKeys(userKeys);

          if (!p) {
            const newProfile = {
              uid: u.uid,
              displayName: u.displayName || 'User',
              email: u.email || '',
              photoURL: u.photoURL || '',
              publicKey: userKeys.jwk,
              status: 'Hey there! I am using Conversize.',
              contacts: [],
              blockedUsers: []
            };
            await userService.updateProfile(u.uid, newProfile);
            setProfile(newProfile);
          } else {
            if (!p.publicKey) {
               await userService.updateProfile(u.uid, { publicKey: userKeys.jwk });
               setProfile({ ...p, publicKey: userKeys.jwk });
            } else {
               setProfile(p);
            }
          }
        } else {
          setProfile(null);
          setKeys(null);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const login = async (providerName: 'google' | 'apple' | 'facebook' | 'microsoft') => {
    if (loginLoading) return;
    setLoginLoading(true);
    try {
      let provider;
      switch (providerName) {
        case 'facebook':
          provider = new FacebookAuthProvider();
          break;
        case 'apple':
          provider = new OAuthProvider('apple.com');
          break;
        case 'microsoft':
          provider = new OAuthProvider('microsoft.com');
          break;
        case 'google':
        default:
          provider = new GoogleAuthProvider();
          provider.setCustomParameters({ prompt: 'select_account' });
          break;
      }

      await signInWithPopup(auth, provider);
      
      if ('Notification' in window && Notification.permission !== 'granted') {
        await Notification.requestPermission();
      }
    } catch (error: any) {
      console.error('Login error:', error);
      if (error.code === 'auth/popup-blocked') {
        toast.error('Sign-in popup blocked. Please allow popups for this site.');
      } else if (error.code === 'auth/operation-not-allowed') {
        toast.error(`${providerName} login is not enabled in Firebase Console yet.`);
      } else if (error.code !== 'auth/cancelled-popup-request') {
        toast.error('Failed to authorize node session.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, keys, loginLoading } as any}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
