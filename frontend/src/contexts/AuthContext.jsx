
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { onIdTokenChanged } from "firebase/auth";
import { auth } from "../firebase/firebase";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [loading, setLoading] = useState(true);
  const [claimsLoading, setClaimsLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const unsubscribe = onIdTokenChanged(
      auth,
      async (currentUser) => {
        if (!active) return;

        setUser(currentUser);

        if (!currentUser) {
          setIsAdmin(false);
          setClaimsLoading(false);
          setLoading(false);
          return;
        }

        setClaimsLoading(true);

        try {
          const tokenResult =
            await currentUser.getIdTokenResult();

          if (!active) return;

          setIsAdmin(tokenResult.claims.admin === true);
        } catch (error) {
          console.error("Unable to retrieve user claims:", error);

          if (active) {
            setIsAdmin(false);
          }
        } finally {
          if (active) {
            setClaimsLoading(false);
            setLoading(false);
          }
        }
      },
      (error) => {
        console.error("Auth state error:", error);

        if (active) {
          setUser(null);
          setIsAdmin(false);
          setClaimsLoading(false);
          setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Force refresh Firebase ID Token and retrieve latest Custom Claims.
  const refreshClaims = useCallback(async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setIsAdmin(false);
      return false;
    }

    setClaimsLoading(true);

    try {
      const tokenResult =
        await currentUser.getIdTokenResult(true);

      const admin = tokenResult.claims.admin === true;

      setUser(currentUser);
      setIsAdmin(admin);

      return admin;
    } catch (error) {
      console.error("Unable to refresh user claims:", error);

      setIsAdmin(false);

      return false;
    } finally {
      setClaimsLoading(false);
    }
  }, []);

  const value = {
    user,
    loading,
    claimsLoading,
    isAdmin,
    isAuthenticated: Boolean(user),
    refreshClaims,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
