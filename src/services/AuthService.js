/**
 * AuthService.js — Simulated AWS Cognito / IAM Authentication
 * 
 * In production, this would use AWS Cognito or Spring Security:
 *   - AWS Cognito User Pools for user management
 *   - JWT tokens for session management
 *   - IAM roles for service-to-service auth
 * 
 * In Spring Boot:
 *   @Configuration
 *   @EnableWebSecurity
 *   public class SecurityConfig {
 *     @Bean
 *     public SecurityFilterChain filterChain(HttpSecurity http) {
 *       http.oauth2ResourceServer().jwt();
 *     }
 *   }
 */

const AUTH_KEY = 'cv_auth_session';
const USERS_KEY = 'cv_db_users';

class AuthService {
  constructor() {
    this.currentUser = null;
    this._loadSession();
  }

  /**
   * Register a new user
   * In AWS Cognito: cognitoClient.signUp({ Username, Password, UserAttributes })
   */
  register(name, email, password) {
    const users = this._getUsers();

    // Check if email already exists
    if (users.find(u => u.email === email)) {
      throw new Error('User with this email already exists');
    }

    const user = {
      id: this._generateId(),
      name,
      email,
      passwordHash: this._hashPassword(password),
      createdAt: new Date().toISOString(),
      storageQuota: 100 * 1024 * 1024, // 100MB quota
      role: 'USER' // IAM role
    };

    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));

    // Auto-login after registration
    return this._createSession(user);
  }

  /**
   * Authenticate user
   * In AWS Cognito: cognitoClient.initiateAuth({ AuthFlow: 'USER_PASSWORD_AUTH' })
   * Returns a JWT-like token
   */
  login(email, password) {
    const users = this._getUsers();
    const user = users.find(u => u.email === email);

    if (!user) {
      throw new Error('Invalid email or password');
    }

    if (user.passwordHash !== this._hashPassword(password)) {
      throw new Error('Invalid email or password');
    }

    return this._createSession(user);
  }

  /**
   * Logout / invalidate session
   * In AWS Cognito: cognitoClient.globalSignOut()
   */
  logout() {
    this.currentUser = null;
    localStorage.removeItem(AUTH_KEY);
  }

  /**
   * Get current authenticated user
   * In Spring Security: SecurityContextHolder.getContext().getAuthentication()
   */
  getCurrentUser() {
    return this.currentUser;
  }

  /**
   * Check if user is authenticated
   * In Spring Security: @PreAuthorize("isAuthenticated()")
   */
  isAuthenticated() {
    if (!this.currentUser) return false;

    // Check token expiry
    const session = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    if (!session) return false;

    if (new Date(session.expiresAt) < new Date()) {
      this.logout();
      return false;
    }

    return true;
  }

  /**
   * Validate and refresh token
   */
  validateToken() {
    const session = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    if (!session) return false;

    if (new Date(session.expiresAt) < new Date()) {
      this.logout();
      return false;
    }

    return true;
  }

  // ============ Private Helpers ============

  _loadSession() {
    const session = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    if (session && new Date(session.expiresAt) > new Date()) {
      this.currentUser = session.user;
    } else {
      localStorage.removeItem(AUTH_KEY);
    }
  }

  _createSession(user) {
    const { passwordHash, ...safeUser } = user;
    const session = {
      user: safeUser,
      token: this._generateJWT(safeUser),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24h
      issuedAt: new Date().toISOString()
    };

    this.currentUser = safeUser;
    localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    return session;
  }

  /**
   * Generate a JWT-like token (base64 encoded)
   * In production: JWT with RS256 signing via AWS Cognito
   */
  _generateJWT(user) {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 86400
    }));
    const signature = btoa(user.id + Date.now());
    return `${header}.${payload}.${signature}`;
  }

  _hashPassword(password) {
    // Simple hash for simulation (in production: bcrypt via Spring Security)
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  _getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  }

  _generateId() {
    return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }
}

const authService = new AuthService();
export default authService;
