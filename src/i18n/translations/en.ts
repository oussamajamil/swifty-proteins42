import type { RenderMode } from '@/components/molecule/molecule-renderer';
import type { AccountErrorCode } from '@/lib/auth/account-store';
import type { BiometricErrorCode, BiometricMethod } from '@/lib/auth/biometrics';
import { PASSWORD_MAX, PASSWORD_MIN, type PasswordRuleId } from '@/lib/auth/password';
import type { LigandErrorKind } from '@/lib/ligands/ligand-error';

import type { Language } from '../language-codes';

interface Message {
  title: string;
  message: string;
}

/**
 * English is the source language: its shape is the `Translations` type, so every other
 * language must provide exactly the same keys (TypeScript reports anything missing).
 * Values are strings, or functions for text with variables.
 */
export const en = {
  common: {
    cancel: 'Cancel',
    ok: 'OK',
    retry: 'Retry',
    tryAgain: 'Try Again',
    pleaseTryAgain: 'Please try again.',
  },

  launch: {
    starting: 'Swifty Protein is starting',
    tagline: 'Ligand structures in 3D',
  },

  navigation: {
    ligands: 'Ligands',
    createAccount: 'Create Account',
    resetPassword: 'Reset Password',
    settings: 'Settings',
  },

  fields: {
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    invalidEmail: 'Enter a valid email address.',
    password: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    search: 'Search',
    clearSearch: 'Clear search',
  },

  login: {
    subtitle: 'Sign in to explore ligand structures in 3D.',
    passwordPlaceholder: 'Your password',
    signIn: 'Sign In',
    signInWith: (method: string) => `Sign in with ${method}`,
    signsYouInAs: (email: string) => `Signs you in as ${email}`,
    asUser: (email: string) => `as ${email}`,
    orUsePassword: 'or use your password',
    forgotPassword: 'Forgot password?',
    newHere: 'New to Swifty Protein?',
    createAccount: 'Create an account',
    biometricsNoHardware: 'Biometric sign-in is not available on this device.',
    biometricsNotEnrolled: (method: string) => `Set up ${method} in your device settings to enable biometric sign-in.`,
    biometricsNotLinked: (method: string) => `Sign in with your password to enable ${method}.`,
    biometricsUnsupported: (method: string) => `This version of the app cannot use ${method}.`,
  },

  forgotPassword: {
    title: 'Forgot your password?',
    subtitle: 'Enter the email of your account. We will send you a link to choose a new password.',
    submit: 'Send Reset Link',
    sentTitle: 'Check your email',
    sent: (email: string) =>
      `If ${email} has an account, a link to choose a new password is on its way. It can take a few minutes. Check your spam folder too.`,
    backToSignIn: 'Back to Sign In',
  },

  register: {
    title: 'Create your account',
    subtitle: 'Sign in with it on any device. Your password is never stored in this app.',
    passwordPlaceholder: 'Choose a strong password',
    confirmPassword: 'Confirm password',
    confirmPlaceholder: 'Type it again',
    passwordsDoNotMatch: 'Passwords do not match.',
    requirements: (list: string) => `Password requirements: ${list}`,
    ruleMet: (rule: string) => `${rule}, met`,
    ruleNotMet: (rule: string) => `${rule}, not met`,
    submit: 'Create Account',
    submitHint: 'Creates your account and signs you in',
  },

  passwordRules: {
    length: `At least ${PASSWORD_MIN} characters`,
    uppercase: 'One uppercase letter',
    lowercase: 'One lowercase letter',
    digit: 'One number',
  } satisfies Record<PasswordRuleId, string>,

  passwordTooLong: `Password must be at most ${PASSWORD_MAX} characters.`,

  auth: {
    missingInfoTitle: 'Missing Information',
    missingInfo: 'Please enter your email and password.',
    tooManyAttemptsTitle: 'Too Many Attempts',
    retryIn: (seconds: number) => `Too many failed attempts. Please try again in ${seconds} seconds.`,
    lockedFor: (seconds: number) => `Too many failed attempts. Sign-in is locked for ${seconds} seconds.`,
    signInFailedTitle: 'Sign-In Failed',
    signInFailed: 'Sign-in failed. Please try again.',
    wrongCredentials: 'Incorrect email or password.',
    usePassword: 'Please sign in with your email and password.',
    methodUnavailableTitle: (method: string) => `${method} Unavailable`,
    biometricPrompt: (email: string) => `Sign in to Swifty Protein as ${email}`,
    emailTakenTitle: 'Email Already Used',
    createFailedTitle: 'Could Not Create Account',
    resetFailedTitle: 'Could Not Send the Link',
    somethingWentWrong: 'Something went wrong. Please try again.',
    welcome: (email: string) => `Account created for ${email}`,
    enableTitle: (method: string) => `Enable ${method}?`,
    enableMessage: (method: string) => `Sign in faster next time using ${method}.`,
    replacesLink: (method: string, email: string) => `This replaces ${method} sign-in for “${email}”.`,
    notNow: 'Not Now',
    enable: 'Enable',
    confirmEnablePrompt: (method: string, email: string) => `Confirm ${method} to enable it for ${email}`,
    enabled: (method: string) => `${method} sign-in enabled`,
    enableFailedTitle: 'Could Not Enable',
    disabled: (method: string) => `${method} sign-in turned off`,
    disableFailedTitle: 'Could Not Turn Off',
    signOutTitle: 'Sign Out?',
    signedInAs: (email: string) => `You are signed in as ${email}.`,
    signOut: 'Sign Out',
  },

  accountErrors: {
    'email-taken': 'This email already has an account. Please sign in instead.',
    'invalid-input': 'Please check your email and password.',
    offline: 'Could not reach the server. Please check your connection and try again.',
    'too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'account-disabled': 'This account has been disabled.',
    'not-configured': 'Email sign-in is off. Turn on Authentication with Email/Password in the Firebase console.',
    'biometric-save-failed': 'Biometric sign-in could not be saved. Please try again.',
  } satisfies Record<AccountErrorCode, string>,

  biometricMethods: {
    faceId: 'Face ID',
    touchId: 'Touch ID',
    fingerprint: 'Fingerprint',
    faceUnlock: 'Face Unlock',
    iris: 'Iris',
    biometrics: 'Biometrics',
  } satisfies Record<BiometricMethod, string>,

  biometricErrors: {
    failed: (method: string) => ({
      title: 'Authentication Failed',
      message: `${method} did not recognize you. Please try again or sign in with your password.`,
    }),
    lockout: (method: string) => ({
      title: 'Too Many Failed Attempts',
      message: `${method} is temporarily locked after too many failed attempts. Sign in with your password, or unlock your device with its passcode to re-enable ${method}.`,
    }),
    cancelled: (method: string) => ({
      title: 'Authentication Cancelled',
      message: `${method} sign-in was cancelled. You can try again or sign in with your password.`,
    }),
    interrupted: () => ({
      title: 'Authentication Interrupted',
      message: 'Authentication was interrupted by the system. Please try again.',
    }),
    fallback: () => ({
      title: 'Use Your Password',
      message: 'Please sign in with your email and password.',
    }),
    timeout: () => ({
      title: 'Authentication Timed Out',
      message: 'Authentication timed out. Please try again.',
    }),
    'not-enrolled': (method: string) => ({
      title: 'Biometrics Not Set Up',
      message: `No ${method} is set up on this device. Set it up in Settings, or sign in with your password.`,
    }),
    'no-passcode': () => ({
      title: 'Passcode Required',
      message: 'Set a device passcode in Settings to use biometric sign-in.',
    }),
    'not-available': (method: string) => ({
      title: 'Biometrics Unavailable',
      message: `${method} is not available right now. Please sign in with your password.`,
    }),
    'not-configured': (method: string) => ({
      title: `${method} Not Supported`,
      message: `This version of the app cannot use ${method}. Please sign in with your password.`,
    }),
    unknown: () => ({
      title: 'Authentication Error',
      message: 'Biometric authentication could not be completed. Please sign in with your password.',
    }),
  } satisfies Record<BiometricErrorCode, (method: string) => Message>,

  ligands: {
    loadFailedTitle: 'Could not load ligands',
    loadFailed: 'The ligand list could not be read. Please try again.',
    summary: (total: number, offline: number) => `${total} ligands · ${offline} available offline`,
    filteredSummary: (shown: number, total: number) => `${shown} of ${total} ligands`,
    searchPlaceholder: 'Search ligand ID (e.g. ATP)',
    searchLabel: 'Search ligands',
    searchHint: 'Filters the list as you type',
    filterLabel: 'Show ligands',
    filterAll: 'All',
    filterOffline: 'Offline',
    noOfflineTitle: 'No offline ligands yet',
    noOffline: 'Ligands you open are saved on this device, so you can view them again without a connection.',
    noMatchTitle: 'No matching ligand',
    noMatch: (query: string) => `No ligand ID contains “${query}”. IDs are 1–5 letters or digits.`,
    noOfflineMatch: (query: string) =>
      `No offline ligand ID contains “${query}”. Switch to All to search every ligand.`,
    rowLabel: (spelledId: string) => `Ligand ${spelledId}`,
    rowHint: 'Opens the 3D model',
    availableOffline: 'Available offline',
    view3d: 'View 3D structure',
    loading: (id: string) => `Loading ${id}`,
    openingOffline: 'Opening offline copy…',
    downloading: 'Downloading from RCSB…',
  },

  viewer: {
    fallbackTitle: 'Ligand',
    back: 'Back to ligand list',
    atoms: (count: number) => (count === 1 ? '1 atom' : `${count} atoms`),
    bonds: (count: number) => (count === 1 ? '1 bond' : `${count} bonds`),
    gestureHint: 'Drag to rotate · Pinch to zoom · Tap an atom',
    modelLabel: (name: string, atoms: string, bonds: string) => `3D model of ${name}, ${atoms} and ${bonds}`,
    modelHint: 'Drag to rotate, pinch to zoom, drag with two fingers to move, tap an atom for details.',
    unavailableTitle: '3D view unavailable',
    unavailable: '3D rendering could not be started on this device (OpenGL ES 3.0 is required).',
    modes: {
      'ball-and-stick': 'Ball & Stick',
      'space-filling': 'Space Fill',
      sticks: 'Sticks',
      wireframe: 'Wireframe',
    } satisfies Record<RenderMode, string>,
    hydrogensOff: 'H off',
    hideHydrogens: 'Hide hydrogen atoms',
    showHydrogens: 'Show hydrogen atoms',
    resetView: 'Reset view',
    share: 'Share an image of the 3D model',
    shareFormatTitle: 'Share 3D Model',
    shareFormatMessage: 'Choose the image format.',
    shareDialogTitle: (id: string, name: string) => `Share ${id} – ${name}`,
    sharingUnavailableTitle: 'Sharing Unavailable',
    sharingUnavailable: 'Sharing is not available on this device.',
    sharingFailedTitle: 'Sharing Failed',
    sharingFailed: 'The image could not be shared. Please try again.',
  },

  atom: {
    title: (id: string) => `Atom ${id}`,
    label: (element: string, id: string, details: string) => `${element} atom ${id}. ${details}`,
    charge: (charge: string) => `charge ${charge}`,
    aromatic: 'aromatic',
  },

  ligandErrors: {
    offline: {
      title: 'No Internet Connection',
      message: 'No internet connection. Please check your network.',
    },
    unreachable: {
      title: 'No Internet Connection',
      message: 'Could not reach the RCSB server. Please check your network and try again.',
    },
    timeout: {
      title: 'Request Timed Out',
      message: 'Request timeout. Please try again.',
    },
    'not-found': {
      title: 'Ligand Not Found',
      message: 'Ligand not found (404). This ligand may not exist in the database.',
    },
    server: {
      title: 'Server Error',
      message: 'The RCSB server could not handle the request. Please try again later.',
    },
    parse: {
      title: 'Invalid Ligand Data',
      message: 'Failed to parse ligand data. The file may be corrupted.',
    },
    'no-coordinates': {
      title: 'No 3D Structure',
      message: 'The RCSB database has no 3D atom coordinates for this ligand, so it cannot be displayed.',
    },
    'too-large': {
      title: 'Ligand Too Large',
      message: 'This ligand is too large to be displayed smoothly on this device.',
    },
    'invalid-id': {
      title: 'Invalid Ligand',
      message: 'This ligand identifier is not valid.',
    },
    cancelled: {
      title: 'Cancelled',
      message: 'Loading was cancelled.',
    },
    unknown: {
      title: 'Something Went Wrong',
      message: 'An unexpected error occurred while loading the ligand. Please try again.',
    },
  } satisfies Record<LigandErrorKind, Message>,

  serverErrorWithStatus: (status: number) =>
    `The RCSB server returned an error (HTTP ${status}). Please try again later.`,

  settings: {
    appearance: 'Appearance',
    appearanceFooter: 'System follows the light or dark mode of your device.',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    language: 'Language',
    languageFooter: 'System uses the language of your device when the app supports it, otherwise English.',
    deviceLanguage: (name: string) => `Device language · ${name}`,
    security: 'Security',
    biometricOff: 'Sign in without your password',
    biometricOn: (email: string) => `Signs you in as ${email}`,
    biometricUsedBy: (email: string) => `Already used by “${email}”`,
    securityFooter:
      'Sign in on this device without your password. Only one account at a time can use biometric sign-in.',
    privacy: 'Privacy',
    privacyOverlay: 'Hide app content',
    privacyOverlayDescription: 'In the app switcher',
    privacyFooter:
      'Covers the screen with the Swifty Protein logo whenever you leave the app, so your data never shows in the app switcher.',
  },

  /** Name of each language, in this language. */
  languageNames: {
    en: 'English',
    fr: 'French',
  } satisfies Record<Language, string>,

  /** Element names by symbol, when they differ from the English name in `elements.ts`. */
  elementNames: {} as Partial<Record<string, string>>,
};

export type Translations = typeof en;
