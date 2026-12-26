import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/auth/password';

import type { Translations } from './en';

/** French typography: a non-breaking space before « ? ! : » and inside « guillemets ». */
const NBSP = ' ';

/** In French, 0 and 1 take the singular. */
function plural(count: number, one: string, many: string): string {
  return `${count} ${Math.abs(count) < 2 ? one : many}`;
}

export const fr: Translations = {
  common: {
    cancel: 'Annuler',
    ok: 'OK',
    retry: 'Réessayer',
    tryAgain: 'Réessayer',
    pleaseTryAgain: 'Veuillez réessayer.',
  },

  launch: {
    starting: 'Swifty Protein démarre',
    tagline: 'Structures de ligands en 3D',
  },

  navigation: {
    ligands: 'Ligands',
    createAccount: 'Créer un compte',
    resetPassword: 'Mot de passe oublié',
    settings: 'Paramètres',
  },

  fields: {
    email: 'Adresse e-mail',
    emailPlaceholder: 'vous@exemple.com',
    invalidEmail: 'Saisissez une adresse e-mail valide.',
    password: 'Mot de passe',
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
    search: 'Rechercher',
    clearSearch: 'Effacer la recherche',
  },

  login: {
    subtitle: 'Connectez-vous pour explorer des structures de ligands en 3D.',
    passwordPlaceholder: 'Votre mot de passe',
    signIn: 'Se connecter',
    signInWith: (method) => `Se connecter avec ${method}`,
    signsYouInAs: (email) => `Vous connecte en tant que ${email}`,
    asUser: (email) => `en tant que ${email}`,
    orUsePassword: 'ou utilisez votre mot de passe',
    forgotPassword: `Mot de passe oublié${NBSP}?`,
    newHere: `Nouveau sur Swifty Protein${NBSP}?`,
    createAccount: 'Créer un compte',
    biometricsNoHardware: 'La connexion biométrique n’est pas disponible sur cet appareil.',
    biometricsNotEnrolled: (method) =>
      `Configurez ${method} dans les réglages de votre appareil pour activer la connexion biométrique.`,
    biometricsNotLinked: (method) => `Connectez-vous avec votre mot de passe pour activer ${method}.`,
    biometricsUnsupported: (method) => `Cette version de l’app ne peut pas utiliser ${method}.`,
  },

  forgotPassword: {
    title: `Mot de passe oublié${NBSP}?`,
    subtitle:
      'Saisissez l’adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.',
    submit: 'Envoyer le lien',
    sentTitle: 'Consultez vos e-mails',
    sent: (email) =>
      `Si un compte existe pour ${email}, un lien pour choisir un nouveau mot de passe va arriver. Cela peut prendre quelques minutes. Vérifiez aussi vos courriers indésirables.`,
    backToSignIn: 'Retour à la connexion',
  },

  register: {
    title: 'Créez votre compte',
    subtitle: 'Utilisez-le sur tous vos appareils. Votre mot de passe n’est jamais enregistré dans l’app.',
    passwordPlaceholder: 'Choisissez un mot de passe robuste',
    confirmPassword: 'Confirmer le mot de passe',
    confirmPlaceholder: 'Saisissez-le à nouveau',
    passwordsDoNotMatch: 'Les mots de passe ne correspondent pas.',
    requirements: (list) => `Exigences du mot de passe${NBSP}: ${list}`,
    ruleMet: (rule) => `${rule}, respecté`,
    ruleNotMet: (rule) => `${rule}, non respecté`,
    submit: 'Créer le compte',
    submitHint: 'Crée votre compte et vous connecte',
  },

  passwordRules: {
    length: `Au moins ${PASSWORD_MIN} caractères`,
    uppercase: 'Une lettre majuscule',
    lowercase: 'Une lettre minuscule',
    digit: 'Un chiffre',
  },

  passwordTooLong: `Le mot de passe doit contenir au plus ${PASSWORD_MAX} caractères.`,

  auth: {
    missingInfoTitle: 'Informations manquantes',
    missingInfo: 'Veuillez saisir votre adresse e-mail et votre mot de passe.',
    tooManyAttemptsTitle: 'Trop de tentatives',
    retryIn: (seconds) =>
      `Trop de tentatives échouées. Veuillez réessayer dans ${plural(seconds, 'seconde', 'secondes')}.`,
    lockedFor: (seconds) =>
      `Trop de tentatives échouées. La connexion est bloquée pendant ${plural(seconds, 'seconde', 'secondes')}.`,
    signInFailedTitle: 'Échec de la connexion',
    signInFailed: 'La connexion a échoué. Veuillez réessayer.',
    wrongCredentials: 'Adresse e-mail ou mot de passe incorrect.',
    usePassword: 'Veuillez vous connecter avec votre adresse e-mail et votre mot de passe.',
    methodUnavailableTitle: (method) => `${method} indisponible`,
    biometricPrompt: (email) => `Connexion à Swifty Protein en tant que ${email}`,
    emailTakenTitle: 'Adresse e-mail déjà utilisée',
    createFailedTitle: 'Impossible de créer le compte',
    resetFailedTitle: 'Impossible d’envoyer le lien',
    somethingWentWrong: 'Une erreur s’est produite. Veuillez réessayer.',
    welcome: (email) => `Compte créé pour ${email}`,
    enableTitle: (method) => `Activer ${method}${NBSP}?`,
    enableMessage: (method) => `Connectez-vous plus rapidement la prochaine fois avec ${method}.`,
    replacesLink: (method, email) =>
      `Cela remplace la connexion par ${method} configurée pour «${NBSP}${email}${NBSP}».`,
    notNow: 'Plus tard',
    enable: 'Activer',
    confirmEnablePrompt: (method, email) => `Confirmez ${method} pour l’activer pour ${email}`,
    enabled: (method) => `Connexion par ${method} activée`,
    enableFailedTitle: 'Activation impossible',
    disabled: (method) => `Connexion par ${method} désactivée`,
    disableFailedTitle: 'Désactivation impossible',
    signOutTitle: `Se déconnecter${NBSP}?`,
    signedInAs: (email) => `Compte actuel${NBSP}: ${email}.`,
    signOut: 'Se déconnecter',
  },

  accountErrors: {
    'email-taken': 'Cette adresse e-mail a déjà un compte. Connectez-vous plutôt.',
    'invalid-input': 'Veuillez vérifier votre adresse e-mail et votre mot de passe.',
    offline: 'Le serveur est injoignable. Vérifiez votre connexion et réessayez.',
    'too-many-requests': 'Trop de tentatives. Patientez quelques minutes, puis réessayez.',
    'account-disabled': 'Ce compte a été désactivé.',
    'not-configured':
      'La connexion par e-mail est désactivée. Activez Authentication avec Email/Password dans la console Firebase.',
    'biometric-save-failed': 'La connexion biométrique n’a pas pu être enregistrée. Veuillez réessayer.',
  },

  biometricMethods: {
    faceId: 'Face ID',
    touchId: 'Touch ID',
    fingerprint: 'Empreinte digitale',
    faceUnlock: 'Reconnaissance faciale',
    iris: 'Iris',
    biometrics: 'Biométrie',
  },

  biometricErrors: {
    failed: (method) => ({
      title: 'Échec de l’authentification',
      message: `${method} n’a pas pu vous identifier. Réessayez ou connectez-vous avec votre mot de passe.`,
    }),
    lockout: (method) => ({
      title: 'Trop de tentatives échouées',
      message: `Après trop de tentatives échouées, ${method} est temporairement indisponible. Connectez-vous avec votre mot de passe, ou déverrouillez votre appareil avec son code pour réactiver ${method}.`,
    }),
    cancelled: (method) => ({
      title: 'Authentification annulée',
      message: `La connexion avec ${method} a été annulée. Vous pouvez réessayer ou vous connecter avec votre mot de passe.`,
    }),
    interrupted: () => ({
      title: 'Authentification interrompue',
      message: 'L’authentification a été interrompue par le système. Veuillez réessayer.',
    }),
    fallback: () => ({
      title: 'Utilisez votre mot de passe',
      message: 'Veuillez vous connecter avec votre adresse e-mail et votre mot de passe.',
    }),
    timeout: () => ({
      title: 'Délai dépassé',
      message: 'L’authentification a expiré. Veuillez réessayer.',
    }),
    'not-enrolled': (method) => ({
      title: 'Biométrie non configurée',
      message: `La biométrie (${method}) n’est pas configurée sur cet appareil. Configurez-la dans les réglages, ou connectez-vous avec votre mot de passe.`,
    }),
    'no-passcode': () => ({
      title: 'Code requis',
      message:
        'Définissez un code de verrouillage dans les réglages de l’appareil pour utiliser la connexion biométrique.',
    }),
    'not-available': (method) => ({
      title: 'Biométrie indisponible',
      message: `${method} n’est pas disponible pour le moment. Veuillez vous connecter avec votre mot de passe.`,
    }),
    'not-configured': (method) => ({
      title: `${method} non pris en charge`,
      message: `Cette version de l’app ne peut pas utiliser ${method}. Veuillez vous connecter avec votre mot de passe.`,
    }),
    unknown: () => ({
      title: 'Erreur d’authentification',
      message: 'L’authentification biométrique n’a pas pu aboutir. Veuillez vous connecter avec votre mot de passe.',
    }),
  },

  ligands: {
    loadFailedTitle: 'Impossible de charger les ligands',
    loadFailed: 'La liste des ligands n’a pas pu être lue. Veuillez réessayer.',
    summary: (total, offline) =>
      `${plural(total, 'ligand', 'ligands')} · ${plural(offline, 'disponible', 'disponibles')} hors ligne`,
    filteredSummary: (shown, total) => `${shown} sur ${plural(total, 'ligand', 'ligands')}`,
    searchPlaceholder: 'Rechercher un ID de ligand (ex. ATP)',
    searchLabel: 'Rechercher des ligands',
    searchHint: 'Filtre la liste pendant la saisie',
    filterLabel: 'Afficher les ligands',
    filterAll: 'Tous',
    filterOffline: 'Hors ligne',
    noOfflineTitle: 'Aucun ligand hors ligne',
    noOffline: 'Les ligands que vous ouvrez sont enregistrés sur cet appareil pour être consultés sans connexion.',
    noMatchTitle: 'Aucun ligand trouvé',
    noMatch: (query) =>
      `Aucun ID de ligand ne contient «${NBSP}${query}${NBSP}». Les ID comportent de 1 à 5 lettres ou chiffres.`,
    noOfflineMatch: (query) =>
      `Aucun ligand hors ligne ne contient «${NBSP}${query}${NBSP}». Choisissez Tous pour chercher parmi tous les ligands.`,
    rowLabel: (spelledId) => `Ligand ${spelledId}`,
    rowHint: 'Ouvre le modèle 3D',
    availableOffline: 'Disponible hors ligne',
    view3d: 'Voir la structure 3D',
    loading: (id) => `Chargement de ${id}`,
    openingOffline: 'Ouverture de la copie hors ligne…',
    downloading: 'Téléchargement depuis RCSB…',
  },

  viewer: {
    fallbackTitle: 'Ligand',
    back: 'Retour à la liste des ligands',
    atoms: (count) => plural(count, 'atome', 'atomes'),
    bonds: (count) => plural(count, 'liaison', 'liaisons'),
    gestureHint: 'Glisser pour pivoter · Pincer pour zoomer · Toucher un atome',
    modelLabel: (name, atoms, bonds) => `Modèle 3D de ${name}, ${atoms} et ${bonds}`,
    modelHint:
      'Glissez pour faire pivoter, pincez pour zoomer, glissez avec deux doigts pour déplacer, touchez un atome pour voir ses détails.',
    unavailableTitle: 'Vue 3D indisponible',
    unavailable: 'Le rendu 3D n’a pas pu démarrer sur cet appareil (OpenGL ES 3.0 est requis).',
    modes: {
      'ball-and-stick': 'Boules et bâtons',
      'space-filling': 'Compact',
      sticks: 'Bâtons',
      wireframe: 'Fil de fer',
    },
    hydrogensOff: 'Sans H',
    hideHydrogens: 'Masquer les atomes d’hydrogène',
    showHydrogens: 'Afficher les atomes d’hydrogène',
    resetView: 'Réinitialiser la vue',
    share: 'Partager une image du modèle 3D',
    shareFormatTitle: 'Partager le modèle 3D',
    shareFormatMessage: 'Choisissez le format de l’image.',
    shareDialogTitle: (id, name) => `Partager ${id} – ${name}`,
    sharingUnavailableTitle: 'Partage indisponible',
    sharingUnavailable: 'Le partage n’est pas disponible sur cet appareil.',
    sharingFailedTitle: 'Échec du partage',
    sharingFailed: 'L’image n’a pas pu être partagée. Veuillez réessayer.',
  },

  atom: {
    title: (id) => `Atome ${id}`,
    label: (element, id, details) => `${element}, atome ${id}. ${details}`,
    charge: (charge) => `charge ${charge}`,
    aromatic: 'aromatique',
  },

  ligandErrors: {
    offline: {
      title: 'Pas de connexion Internet',
      message: 'Aucune connexion Internet. Veuillez vérifier votre réseau.',
    },
    unreachable: {
      title: 'Pas de connexion Internet',
      message: 'Impossible de joindre le serveur RCSB. Vérifiez votre réseau et réessayez.',
    },
    timeout: {
      title: 'Délai dépassé',
      message: 'La requête a expiré. Veuillez réessayer.',
    },
    'not-found': {
      title: 'Ligand introuvable',
      message: 'Ligand introuvable (404). Ce ligand n’existe peut-être pas dans la base de données.',
    },
    server: {
      title: 'Erreur du serveur',
      message: 'Le serveur RCSB n’a pas pu traiter la requête. Veuillez réessayer plus tard.',
    },
    parse: {
      title: 'Données de ligand invalides',
      message: 'Impossible de lire les données du ligand. Le fichier est peut-être corrompu.',
    },
    'no-coordinates': {
      title: 'Aucune structure 3D',
      message: 'La base RCSB ne contient pas de coordonnées 3D pour ce ligand, il ne peut donc pas être affiché.',
    },
    'too-large': {
      title: 'Ligand trop volumineux',
      message: 'Ce ligand est trop volumineux pour être affiché de façon fluide sur cet appareil.',
    },
    'invalid-id': {
      title: 'Ligand invalide',
      message: 'Cet identifiant de ligand n’est pas valide.',
    },
    cancelled: {
      title: 'Annulé',
      message: 'Le chargement a été annulé.',
    },
    unknown: {
      title: 'Une erreur s’est produite',
      message: 'Une erreur inattendue s’est produite lors du chargement du ligand. Veuillez réessayer.',
    },
  },

  serverErrorWithStatus: (status) =>
    `Le serveur RCSB a renvoyé une erreur (HTTP ${status}). Veuillez réessayer plus tard.`,

  settings: {
    appearance: 'Apparence',
    appearanceFooter: 'Système suit le mode clair ou sombre de votre appareil.',
    system: 'Système',
    light: 'Clair',
    dark: 'Sombre',
    language: 'Langue',
    languageFooter: 'Système utilise la langue de votre appareil si l’app la prend en charge, sinon l’anglais.',
    deviceLanguage: (name) => `Langue de l’appareil · ${name}`,
    security: 'Sécurité',
    biometricOff: 'Connexion sans mot de passe',
    biometricOn: (email) => `Vous connecte en tant que ${email}`,
    biometricUsedBy: (email) => `Le compte «${NBSP}${email}${NBSP}» l’utilise déjà`,
    securityFooter:
      'Connectez-vous sur cet appareil sans mot de passe. Un seul compte à la fois peut utiliser la connexion biométrique.',
    privacy: 'Confidentialité',
    privacyOverlay: 'Masquer le contenu',
    privacyOverlayDescription: 'Dans le sélecteur d’apps',
    privacyFooter:
      'Recouvre l’écran avec le logo Swifty Protein dès que vous quittez l’app, pour que vos données n’apparaissent jamais dans le sélecteur d’apps.',
  },

  languageNames: {
    en: 'Anglais',
    fr: 'Français',
  },

  elementNames: {
    X: 'Élément inconnu',
    H: 'Hydrogène',
    D: 'Deutérium',
    He: 'Hélium',
    Be: 'Béryllium',
    B: 'Bore',
    C: 'Carbone',
    N: 'Azote',
    O: 'Oxygène',
    F: 'Fluor',
    Ne: 'Néon',
    Mg: 'Magnésium',
    Si: 'Silicium',
    P: 'Phosphore',
    S: 'Soufre',
    Cl: 'Chlore',
    Ti: 'Titane',
    Cr: 'Chrome',
    Mn: 'Manganèse',
    Fe: 'Fer',
    Cu: 'Cuivre',
    Se: 'Sélénium',
    Br: 'Brome',
    Mo: 'Molybdène',
    Tc: 'Technétium',
    Ru: 'Ruthénium',
    Ag: 'Argent',
    Sn: 'Étain',
    Sb: 'Antimoine',
    Te: 'Tellure',
    I: 'Iode',
    Xe: 'Xénon',
    Cs: 'Césium',
    Ba: 'Baryum',
    La: 'Lanthane',
    Ce: 'Cérium',
    Pr: 'Praséodyme',
    Nd: 'Néodyme',
    Pm: 'Prométhium',
    Lu: 'Lutécium',
    Ta: 'Tantale',
    W: 'Tungstène',
    Re: 'Rhénium',
    Pt: 'Platine',
    Au: 'Or',
    Hg: 'Mercure',
    Pb: 'Plomb',
    At: 'Astate',
    Am: 'Américium',
    Bk: 'Berkélium',
    Md: 'Mendélévium',
    No: 'Nobélium',
    Mt: 'Meitnérium',
  },
};
