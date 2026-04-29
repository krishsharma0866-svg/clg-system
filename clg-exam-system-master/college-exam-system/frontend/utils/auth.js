export const ROLES = {
  STUDENT: 'STUDENT',
  FACULTY: 'FACULTY',
  EXAMINER: 'EXAMINER',
  ADMIN: 'ADMIN',
  HOD: 'HOD',
};

export const getUserFromStorage = () => {
  if (typeof window === 'undefined') return null;
  
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
};

export const getTokenFromStorage = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
};

export const setAuthData = (token, user) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }
};

export const clearAuthData = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

export const isAuthenticated = () => {
  return !!getTokenFromStorage();
};

export const hasRole = (allowedRoles) => {
  const user = getUserFromStorage();
  if (!user) return false;
  
  if (typeof allowedRoles === 'string') {
    return user.role === allowedRoles;
  }
  
  return allowedRoles.includes(user.role);
};

export const decodeJWT = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

export const isTokenExpired = (token) => {
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) return true;
  return decoded.exp * 1000 < Date.now();
};

export const getRoleRedirectPath = (role) => {
  switch (role) {
    case ROLES.STUDENT:
      return '/student/dashboard';
    case ROLES.FACULTY:
      return '/faculty/dashboard';
    case ROLES.EXAMINER:
      return '/examiner/dashboard';
    case ROLES.ADMIN:
      return '/admin/dashboard';
    case ROLES.HOD:
      return '/hod/dashboard';
    default:
      return '/auth/login';
  }
};

export const requireAuth = (router) => {
  if (!isAuthenticated()) {
    router.push('/auth/login');
    return false;
  }
  
  const token = getTokenFromStorage();
  if (isTokenExpired(token)) {
    clearAuthData();
    router.push('/auth/login');
    return false;
  }
  
  return true;
};

export const requireRole = (allowedRoles, router) => {
  if (!requireAuth(router)) return false;
  
  if (!hasRole(allowedRoles)) {
    router.push('/auth/unauthorized');
    return false;
  }
  
  return true;
};
