import { storageService, STORAGE_KEYS } from './storageService';

export const authService = {
  login(email, password) {
    const users = storageService.getData(STORAGE_KEYS.USERS) || [];
    const matched = users.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (matched) {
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
