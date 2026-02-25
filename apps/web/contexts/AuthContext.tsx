// contexts/AuthContext.tsx

import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { User, UserRole } from '../types';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (user: User) => void;
  deleteUser: (userId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VNL_USERS_KEY = 'vnl_users';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const storedUsers = localStorage.getItem(VNL_USERS_KEY);
    const createDefaultUsers = () => {
        const now = Date.now();
        const defaultAdmin: User = { id: `user-${now}-1`, email: 'admin@app.com', password: 'admin', role: UserRole.Admin };
        const defaultRefereeCommittee: User = { id: `user-${now}-2`, email: 'referee@app.com', password: 'referee', role: UserRole.RefereeCommittee };
        // Club user can be scoped later to a league/team from the Users tab.
        const defaultClub: User = { id: `user-${now}-3`, email: 'club@app.com', password: 'club', role: UserRole.Club, leagueId: '', teamId: '' };
        const defaultJournalist: User = { id: `user-${now}-4`, email: 'journalist@app.com', password: 'journalist', role: UserRole.Journalist };
        const defaultUsers = [defaultAdmin, defaultRefereeCommittee, defaultClub, defaultJournalist];
        setUsers(defaultUsers);
        localStorage.setItem(VNL_USERS_KEY, JSON.stringify(defaultUsers));
    };

    if (storedUsers) {
      try {
        const parsed = JSON.parse(storedUsers) as any[];
        // Lightweight migration for older user objects.
        const migrated = parsed.map(u => ({
          ...u,
          leagueId: typeof u.leagueId === 'string' ? u.leagueId : '',
          teamId: typeof u.teamId === 'string' ? u.teamId : '',
        })) as User[];
        setUsers(migrated);
      } catch (error) {
        console.error("Failed to parse users from localStorage, resetting...", error);
        createDefaultUsers();
      }
    } else {
      createDefaultUsers();
    }
  }, []);

  const saveUsers = (updatedUsers: User[]) => {
    setUsers(updatedUsers);
    localStorage.setItem(VNL_USERS_KEY, JSON.stringify(updatedUsers));
  }

  const login = (email: string, password: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (user && user.password === password) {
        setCurrentUser(user);
        resolve();
      } else if (user) {
        reject(new Error('invalidPassword'));
      } else {
        reject(new Error('userNotFound'));
      }
    });
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const addUser = (user: Omit<User, 'id'>) => {
    const newUser: User = {
        ...user,
        id: `user-${Date.now()}`
    };
    saveUsers([...users, newUser]);
  };

  const updateUser = (updatedUser: User) => {
    const newUsers = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    saveUsers(newUsers);
  };

  const deleteUser = (userId: string) => {
    const newUsers = users.filter(u => u.id !== userId);
    saveUsers(newUsers);
  };


  return (
    <AuthContext.Provider value={{ currentUser, users, login, logout, addUser, updateUser, deleteUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};