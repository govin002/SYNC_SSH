# Design Document: User Authentication Security

## Overview

This design document specifies the architecture and implementation details for adding comprehensive user authentication and security features to the VPN Manager Electron application. The system extends the existing PIN-only lock functionality to include full user account management with email-based authentication, password recovery, and enhanced security features.

### Goals

- Implement secure email/password authentication system
- Provide password recovery via email verification
- Enhance PIN security with email-based reset capability
- Maintain backward compatibility with existing PIN-only users
- Ensure secure session management and persistence
- Implement comprehensive security event logging

### Non-Goals

- Multi-factor authentication (MFA) beyond email verification
- OAuth/SSO integration with third-party providers
- Biometric authentication
- Cloud-based account synchronization

### Technology Stack

- **Frontend**: React 18 with TypeScript
- **Backend**: Electron Main Process (Node.js)
- **Cryptography**: Node.js crypto module, bcrypt for password hashing
- **Storage**: Electron Store for encrypted local data persistence
- **Email**: Nodemailer for SMTP email delivery
- **Validation**: Zod for schema validation


## Architecture

### System Architecture

The authentication system follows a layered architecture pattern with clear separation between presentation, business logic, and data persistence layers:

```
┌─────────────────────────────────────────────────────────────┐
│                     Renderer Process (React)                 │
├─────────────────────────────────────────────────────────────┤
│  UI Components                                               │
│  ├─ LoginScreen                                              │
│  ├─ RegistrationScreen                                       │
│  ├─ PasswordRecoveryScreen                                   │
│  ├─ PINSetupScreen                                           │
│  ├─ LockScreen (enhanced)                                    │
│  └─ SecurityLogView                                          │
├─────────────────────────────────────────────────────────────┤
│  Context & State Management                                  │
│  └─ AuthContext (session state, user info)                   │
└─────────────────────────────────────────────────────────────┘
                            │
                    IPC Communication
                            │
┌─────────────────────────────────────────────────────────────┐
│                      Main Process (Node.js)                  │
├─────────────────────────────────────────────────────────────┤
│  IPC Handlers                                                │
│  └─ Authentication API endpoints                             │
├─────────────────────────────────────────────────────────────┤
│  Business Logic Services                                     │
│  ├─ AuthenticationService                                    │
│  ├─ PasswordRecoveryService                                  │
│  ├─ PINService                                               │
│  ├─ SessionService                                           │
│  ├─ EmailService                                             │
│  └─ SecurityLogService                                       │
├─────────────────────────────────────────────────────────────┤
│  Data Access Layer                                           │
│  ├─ UserRepository                                           │
│  ├─ TokenRepository                                          │
│  └─ SecurityLogRepository                                    │
├─────────────────────────────────────────────────────────────┤
│  Storage Layer                                               │
│  └─ Encrypted Local Storage (electron-store)                │
└─────────────────────────────────────────────────────────────┘
```

### Security Architecture


**Encryption Strategy**:
- Passwords: bcrypt hashing with cost factor 10
- PINs: bcrypt hashing with cost factor 10
- Session tokens: AES-256-GCM encryption
- Local storage: AES-256-GCM encryption via electron-store
- Reset tokens: Cryptographically secure random tokens (32 bytes)

**Security Boundaries**:
- All authentication logic runs in the Main Process (trusted)
- Renderer Process communicates via IPC (untrusted boundary)
- No sensitive data (passwords, tokens) stored in Renderer Process
- All cryptographic operations performed in Main Process

**Rate Limiting**:
- Login attempts: 5 failures per email per 15 minutes
- PIN attempts: 10 failures per 5 minutes (then require full login)
- Password reset requests: 3 requests per email per hour
- PIN reset requests: 3 requests per email per hour

### Data Flow Diagrams

**User Registration Flow**:
```
User → RegistrationScreen → IPC → AuthenticationService
                                    ├─ Validate email/password
                                    ├─ Hash password (bcrypt)
                                    ├─ Create user account
                                    ├─ Generate verification token
                                    ├─ Send verification email
                                    └─ Create session → Return to UI
```

**Login Flow**:
```
User → LoginScreen → IPC → AuthenticationService
                            ├─ Check rate limit
                            ├─ Verify credentials
                            ├─ Log security event
                            └─ SessionService
                                ├─ Create session token
                                ├─ Encrypt and store token
                                └─ Return session → Update UI
```

**Password Recovery Flow**:
```
User → ForgotPassword → IPC → PasswordRecoveryService
                               ├─ Generate reset token
                               ├─ Store token with expiry
                               └─ EmailService → Send reset link

User clicks link → ResetPasswordScreen → IPC → PasswordRecoveryService
                                                ├─ Validate token
                                                ├─ Hash new password
                                                ├─ Update user account
                                                ├─ Invalidate token
                                                └─ Log security event
```


## Components and Interfaces

### Frontend Components

#### LoginScreen Component
```typescript
interface LoginScreenProps {}

interface LoginScreenState {
  email: string
  password: string
  error: string | null
  isLoading: boolean
}

// Responsibilities:
// - Display email/password input fields
// - Validate input format client-side
// - Handle form submission
// - Display error messages
// - Navigate to registration or password recovery
```

#### RegistrationScreen Component
```typescript
interface RegistrationScreenProps {}

interface RegistrationScreenState {
  email: string
  password: string
  confirmPassword: string
  error: string | null
  isLoading: boolean
}

// Responsibilities:
// - Display registration form
// - Validate password requirements client-side
// - Handle registration submission
// - Display success message and verification reminder
```

#### PasswordRecoveryScreen Component
```typescript
interface PasswordRecoveryScreenProps {
  mode: 'request' | 'reset'
  token?: string
}

interface PasswordRecoveryState {
  email: string
  newPassword: string
  confirmPassword: string
  error: string | null
  success: boolean
  isLoading: boolean
}

// Responsibilities:
// - Display email input for recovery request
// - Display new password form when token is present
// - Handle recovery flow
// - Show success/error messages
```

#### PINSetupScreen Component
```typescript
interface PINSetupScreenProps {
  mode: 'create' | 'change'
  onComplete: () => void
}

interface PINSetupState {
  pin: string
  confirmPin: string
  error: string | null
}

// Responsibilities:
// - Display PIN creation interface
// - Require PIN confirmation
// - Validate PIN format (4 digits)
// - Handle PIN setup completion
```


#### Enhanced LockScreen Component
```typescript
interface LockScreenProps {}

interface LockScreenState {
  pin: string
  error: string | null
  failedAttempts: number
  requiresFullLogin: boolean
}

// Responsibilities:
// - Display PIN entry interface
// - Track failed attempts
// - Switch to full login after rate limit exceeded
// - Provide "Forgot PIN" option
// - Handle PIN verification
```

#### SecurityLogView Component
```typescript
interface SecurityLogViewProps {}

interface SecurityLogEntry {
  id: string
  timestamp: string
  eventType: 'login' | 'login_failed' | 'password_changed' | 'pin_changed' | 'logout'
  details: string
  ipAddress?: string
}

// Responsibilities:
// - Display security event log
// - Format timestamps
// - Show event details
// - Support filtering/searching
```

### Backend Services

#### AuthenticationService
```typescript
class AuthenticationService {
  // User registration
  async register(email: string, password: string): Promise<{
    success: boolean
    userId?: string
    error?: string
  }>

  // User login
  async login(email: string, password: string): Promise<{
    success: boolean
    sessionToken?: string
    userId?: string
    requiresPinSetup?: boolean
    error?: string
  }>

  // Logout
  async logout(sessionToken: string): Promise<void>

  // Verify session
  async verifySession(sessionToken: string): Promise<{
    valid: boolean
    userId?: string
  }>

  // Email verification
  async verifyEmail(token: string): Promise<{
    success: boolean
    error?: string
  }>

  // Resend verification email
  async resendVerification(email: string): Promise<{
    success: boolean
    error?: string
  }>
}
```


#### PasswordRecoveryService
```typescript
class PasswordRecoveryService {
  // Initiate password recovery
  async initiateRecovery(email: string): Promise<{
    success: boolean
    error?: string
  }>

  // Validate reset token
  async validateResetToken(token: string): Promise<{
    valid: boolean
    email?: string
    error?: string
  }>

  // Complete password reset
  async resetPassword(token: string, newPassword: string): Promise<{
    success: boolean
    error?: string
  }>
}
```

#### PINService
```typescript
class PINService {
  // Set or update PIN
  async setPin(userId: string, pin: string): Promise<{
    success: boolean
    error?: string
  }>

  // Verify PIN
  async verifyPin(userId: string, pin: string): Promise<{
    valid: boolean
    remainingAttempts?: number
  }>

  // Initiate PIN reset
  async initiatePinReset(userId: string): Promise<{
    success: boolean
    error?: string
  }>

  // Complete PIN reset
  async resetPin(token: string, newPin: string): Promise<{
    success: boolean
    error?: string
  }>

  // Check if user has PIN configured
  async hasPin(userId: string): Promise<boolean>

  // Remove PIN
  async removePin(userId: string): Promise<void>
}
```

#### SessionService
```typescript
class SessionService {
  // Create new session
  async createSession(userId: string): Promise<string>

  // Validate session token
  async validateSession(token: string): Promise<{
    valid: boolean
    userId?: string
  }>

  // Invalidate session
  async invalidateSession(token: string): Promise<void>

  // Clean expired sessions
  async cleanExpiredSessions(): Promise<void>
}
```


#### EmailService
```typescript
interface EmailConfig {
  host: string
  port: number
  secure: boolean
  auth: {
    user: string
    pass: string
  }
  from: string
}

class EmailService {
  // Send verification email
  async sendVerificationEmail(email: string, token: string): Promise<void>

  // Send password reset email
  async sendPasswordResetEmail(email: string, token: string): Promise<void>

  // Send PIN reset email
  async sendPinResetEmail(email: string, token: string): Promise<void>

  // Configure email settings
  async configure(config: EmailConfig): Promise<void>
}
```

#### SecurityLogService
```typescript
interface SecurityEvent {
  userId: string
  eventType: 'login' | 'login_failed' | 'password_changed' | 'pin_changed' | 
            'pin_reset' | 'logout' | 'email_verified'
  timestamp: Date
  details?: string
  ipAddress?: string
}

class SecurityLogService {
  // Log security event
  async logEvent(event: SecurityEvent): Promise<void>

  // Get user's security log
  async getUserLog(userId: string, limit?: number): Promise<SecurityEvent[]>

  // Clean old logs (keep last 50 per user)
  async cleanOldLogs(): Promise<void>
}
```

### IPC API Interface

```typescript
// Exposed via contextBridge in preload.ts
interface AuthAPI {
  // Authentication
  register(email: string, password: string): Promise<RegisterResult>
  login(email: string, password: string): Promise<LoginResult>
  logout(): Promise<void>
  verifyEmail(token: string): Promise<VerifyResult>
  resendVerification(email: string): Promise<GenericResult>

  // Password recovery
  initiatePasswordRecovery(email: string): Promise<GenericResult>
  resetPassword(token: string, newPassword: string): Promise<GenericResult>

  // PIN management
  setPin(pin: string): Promise<GenericResult>
  verifyPin(pin: string): Promise<VerifyPinResult>
  initiatePinReset(): Promise<GenericResult>
  resetPin(token: string, newPin: string): Promise<GenericResult>
  hasPin(): Promise<boolean>
  removePin(): Promise<void>

  // Session
  getCurrentUser(): Promise<UserInfo | null>
  getSecurityLog(): Promise<SecurityEvent[]>

  // Email configuration (for settings)
  configureEmail(config: EmailConfig): Promise<GenericResult>
}
```

