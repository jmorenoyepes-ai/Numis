/**
 * Política de privacidad de Numis (RNF-18, Ley 1581 de 2012 de Colombia).
 *
 * One source for the app (registro and Ajustes › Privacidad) and, later, the web (Fase 7).
 * Change PRIVACY_POLICY_VERSION whenever the text changes in substance: signup only accepts
 * the current version, and the server stores which version each person accepted and when.
 */

/** Date of the text in force (YYYY-MM-DD). */
export const PRIVACY_POLICY_VERSION = '2026-12-17';

export interface PolicySection {
  title: string;
  paragraphs: readonly string[];
}

export const PRIVACY_POLICY_TITLE = 'Política de privacidad';

export const PRIVACY_POLICY_SUMMARY =
  'Numis guarda tus finanzas primero en tu celular, cifradas. Solo las enviamos a nuestro servidor para hacer copia y pasarlas a tus otros celulares. No las vendemos, no hay publicidad y no usamos analítica de terceros.';

export const PRIVACY_POLICY_SECTIONS: readonly PolicySection[] = [
  {
    title: 'Quién trata tus datos',
    paragraphs: [
      'Numis es una app de finanzas personales hecha por un equipo estudiantil en Colombia. Somos los responsables del tratamiento de los datos que guardas en ella, según la Ley 1581 de 2012 y el Decreto 1377 de 2013.',
    ],
  },
  {
    title: 'Qué datos guardamos',
    paragraphs: [
      'Tu correo, tu nombre de usuario, el nombre que quieres ver en la app y tu contraseña (la guarda nuestro proveedor de autenticación cifrada; nosotros nunca la vemos).',
      'Lo que tú anotas: movimientos, categorías, bolsillos, metas, presupuestos, recurrentes, favoritos y tus preferencias. Si la pones, también tu foto de perfil.',
      'No pedimos tu cédula, tus cuentas bancarias, tu ubicación ni tus contactos, y no leemos tus mensajes.',
    ],
  },
  {
    title: 'Para qué los usamos',
    paragraphs: [
      'Solo para que la app funcione: mostrarte tus saldos, reportes y avisos, guardar una copia de seguridad y sincronizar tus datos entre tus celulares.',
      'No vendemos ni prestamos tus datos, no mostramos publicidad y no usamos herramientas de analítica de terceros.',
    ],
  },
  {
    title: 'Dónde se guardan y cómo los cuidamos',
    paragraphs: [
      'En tu celular, en una base de datos cifrada cuya llave queda en el almacén seguro del sistema. La app puede pedir tu huella, tu rostro o un PIN para abrirse.',
      'En nuestro servidor, que usa Supabase (base de datos y autenticación) y Vercel (la API). Pueden estar fuera de Colombia; los usamos solo para guardar y sincronizar tus datos. Todo viaja cifrado (HTTPS) y cada persona solo puede leer sus propios datos.',
    ],
  },
  {
    title: 'Tus derechos',
    paragraphs: [
      'Puedes conocer, actualizar y corregir tus datos cuando quieras desde la app.',
      'Puedes descargarlos en Ajustes › Exportar (un archivo CSV que se crea en tu celular).',
      'Puedes eliminar tu cuenta en Ajustes › Cuenta: borramos tus datos del servidor, incluida tu foto, y se cierra tu sesión en ese celular.',
      'Puedes retirar tu autorización en cualquier momento eliminando tu cuenta, y presentar quejas ante la Superintendencia de Industria y Comercio (SIC).',
    ],
  },
  {
    title: 'Cuánto tiempo los guardamos',
    paragraphs: ['Mientras tengas tu cuenta. Al eliminarla, se borran del servidor de inmediato.'],
  },
  {
    title: 'Cambios a esta política',
    paragraphs: [
      'Si la cambiamos en algo importante, te la mostraremos de nuevo en la app para que la aceptes antes de seguir.',
    ],
  },
];

/** What the server records when someone accepts the policy at signup. */
export interface PrivacyConsent {
  version: string;
  accepted_at: string;
}
