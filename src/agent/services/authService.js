import { storageService, STORAGE_KEYS } from './storageService';
import { initialUsers } from '../data/initialData';

export const authService = {
  login(email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPass = password || '';
    const storedUsers = storageService.getData(STORAGE_KEYS.USERS);
    const candidateUsers = Array.isArray(storedUsers) && storedUsers.length > 0 ? storedUsers : initialUsers;

    // Match against stored staff list first, falling back to canonical initialUsers if local users were overwritten
    const matched =
      candidateUsers.find(
        u => u.email?.toLowerCase() === cleanEmail && u.password === cleanPass
      ) ||
      initialUsers.find(
        u => u.email?.toLowerCase() === cleanEmail && u.password === cleanPass
      );

    if (matched) {
      if (!Array.isArray(storedUsers) || !storedUsers.some(u => u.email?.toLowerCase() === cleanEmail)) {
        storageService.setData(STORAGE_KEYS.USERS, initialUsers);
      }
      const authState = {
        user: matched,
        isAuthenticated: true,
        loginTime: new Date().toISOString()
      };
      storageService.setData(STORAGE_KEYS.AUTH, authState);
      return { success: true, user: matched };
    }

    return { success: false, error: 'Invalid email or password. Please use demo credentials.' };
  },

  logout() {
    storageService.setData(STORAGE_KEYS.AUTH, {
      user: null,
      isAuthenticated: false
    });
    return true;
  },

  getCurrentUser() {
    const authState = storageService.getData(STORAGE_KEYS.AUTH);
    return authState && authState.isAuthenticated ? authState.user : null;
  },

  checkPermission(userRole, requiredRoles) {
    if (!requiredRoles || requiredRoles.length === 0) return true;
    if (userRole === 'Super Admin' || userRole === 'FPO Admin') return true;
    return requiredRoles.includes(userRole);
  }
};
