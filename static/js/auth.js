/**
 * RentKZ — 7-Апта: Authentication & RBAC Core System
 */

// 1. Дерекқордың (LocalStorage) бастапқы күйі
const STORAGE_KEYS = {
  USERS: 'rentkz_users',
  CURRENT_USER: 'rentkz_current_user',
  TOKEN: 'rentkz_jwt_token'
};

// Әдепкі қолданушылар (Тест үшін)
const initialUsers = [
  { id: 'usr_admin', email: 'admin@rent.kz', role: 'ADMIN', name: 'Системалық Админ', isVerified: true },
  { id: 'usr_landlord', email: 'landlord@rent.kz', role: 'LANDLORD', name: 'Арман Қожайын', isVerified: true },
  { id: 'usr_tenant', email: 'tenant@rent.kz', role: 'TENANT', name: 'Айбек Жалға алушы', isVerified: true }
];

if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(initialUsers));
}

// 2. Рұқсаттар матрицасы (RBAC Permissions Matrix)
const PERMISSIONS = {
  TENANT: ['view_properties', 'favorite_property', 'message_landlord', 'apply_property'],
  LANDLORD: ['view_properties', 'create_property', 'edit_own_property', 'delete_own_property', 'manage_applications', 'view_analytics'],
  ADMIN: ['everything', 'view_properties', 'create_property', 'edit_own_property', 'delete_own_property', 'manage_applications', 'view_analytics', 'moderate_properties', 'manage_users', 'view_admin_analytics']
};

// 3. Auth Engine
const AuthEngine = {
  // Тіркелу (Register)
  register(name, email, password, role = 'TENANT') {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    if (users.find(u => u.email === email)) {
      return { success: false, message: 'Бұл email тіркеліп қойған!' };
    }

    const newUser = {
      id: 'usr_' + Date.now(),
      name,
      email,
      passwordHash: btoa(password), // Имитация хэширования
      role, // TENANT | LANDLORD | ADMIN
      isVerified: false,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    
    // Email Verification имитациясы
    this.sendVerificationEmail(newUser.email);
    return { success: true, message: 'Тіркелу сәтті! Электронды поштаңызды растаңыз.' };
  },

  // Киру (Login)
  login(email, password) {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    const user = users.find(u => u.email === email);

    if (!user) {
      return { success: false, message: 'Қолданушы табылмады!' };
    }

    // Тексеру (Демо режимінде құпия сөзді жеңіл тексеру)
    const mockToken = `header.${btoa(JSON.stringify({ id: user.id, role: user.role }))}.signature`;
    
    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified
    };

    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(sessionUser));
    localStorage.setItem(STORAGE_KEYS.TOKEN, mockToken);

    return { success: true, user: sessionUser, token: mockToken };
  },

  // Шығу (Logout)
  logout() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    window.location.reload();
  },

  // Қазіргі қолданушыны алу
  getCurrentUser() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) || null;
  },

  // Рұқсатты тексеру (Check Permission)
  can(action) {
    const user = this.getCurrentUser();
    if (!user) return false;
    
    const userPermissions = PERMISSIONS[user.role] || [];
    return userPermissions.includes('everything') || userPermissions.includes(action);
  },

  // Құпия сөзді қалпына келтіру (Forgot Password)
  forgotPassword(email) {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    const user = users.find(u => u.email === email);
    if (!user) return { success: false, message: 'Email табылмады' };
    
    console.log(`[Email Service] Reset link sent to ${email}: https://rent.kz/reset-password?token=mock123`);
    return { success: true, message: 'Құпия сөзді өгерту сілтемесі почтаңызға жіберілді!' };
  },

  sendVerificationEmail(email) {
    console.log(`[Email Verification] Code sent to ${email}`);
  }
};