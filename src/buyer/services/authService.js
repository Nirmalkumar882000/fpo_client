import { buyerStorageService, BUYER_STORAGE_KEYS } from './storageService';

export const buyerAuthService = {
  login(email, password) {
    const users = buyerStorageService.getData(BUYER_STORAGE_KEYS.USERS) || [];
    const matched = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    // Demo authentication check
    if (matched || (email.toLowerCase() === 'buyer@velaanbay.com' && password === 'Buyer@123')) {
      const activeUser = matched || {
        id: 'usr_buyer_01',
        name: 'Senthil Kumar',
        email: 'buyer@velaanbay.com',
        phone: '+91 98433 12901'
      };

      const authState = {
        user: activeUser,
        isAuthenticated: true,
        loginTime: new Date().toISOString()
      };
      buyerStorageService.setData(BUYER_STORAGE_KEYS.AUTH, authState);
      return { success: true, user: activeUser };
    }

    return { success: false, error: 'Invalid buyer email or password. Use demo: buyer@velaanbay.com / Buyer@123' };
  },

  register(userData) {
    const users = buyerStorageService.getData(BUYER_STORAGE_KEYS.USERS) || [];
    const newUser = {
      ...userData,
      id: `usr_${Date.now()}`,
      addresses: [
        {
          id: `addr_${Date.now()}`,
          name: userData.name,
          phone: userData.phone,
          address: userData.address || '',
          district: userData.district || 'Coimbatore',
          state: 'Tamil Nadu',
          pincode: userData.pincode || '641001',
          isDefault: true
        }
      ]
    };

    users.push(newUser);
    buyerStorageService.setData(BUYER_STORAGE_KEYS.USERS, users);

    const authState = {
      user: newUser,
      isAuthenticated: true,
      loginTime: new Date().toISOString()
    };
    buyerStorageService.setData(BUYER_STORAGE_KEYS.AUTH, authState);
    return { success: true, user: newUser };
  },

  logout() {
    buyerStorageService.setData(BUYER_STORAGE_KEYS.AUTH, {
      user: null,
      isAuthenticated: false
    });
    return true;
  },

  getCurrentUser() {
    const authState = buyerStorageService.getData(BUYER_STORAGE_KEYS.AUTH);
    return authState && authState.isAuthenticated ? authState.user : null;
  }
};
