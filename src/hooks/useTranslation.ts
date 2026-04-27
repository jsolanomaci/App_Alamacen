import { useState, useEffect, useCallback } from 'react';
import type { Lang } from '../lib/types';
import { DB } from '../lib/db';

// ── Diccionario de traducciones ─────────────────────────────────────────────
export const TRANSLATIONS = {
  es: {
    // App
    appTitle: 'Registro Almacén',
    // Navegación
    navDashboard: 'Dashboard',
    navSettings: 'Config',
    // Secciones del formulario
    sectionControl: 'Control del Pedido',
    sectionProduct: 'Identificación de Pieza',
    sectionStatus: 'Estado de la Pieza',
    sectionPhoto: 'Evidencia Visual',
    // Campos de control
    labelOrderId: 'ID de Pedido',
    placeholderOrderId: 'Ej: PED-2024-001',
    labelDealer: 'Dealer / Proveedor',
    selectDealer: '-- Seleccionar --',
    labelOperator: 'Operario',
    placeholderOperator: 'Nombre del operario',
    labelDate: 'Fecha',
    // Escáner
    btnScan: 'Escanear Código de Barras',
    btnManualEntry: 'Entrada Manual',
    labelManualBarcode: 'Código de Barras (Manual)',
    placeholderManualBarcode: 'Introducir código manualmente',
    // Estados
    statusCritical: 'Crítico',
    statusCriticalSub: 'Muy mal',
    statusDamaged: 'Dañado',
    statusDamagedSub: 'Mal',
    statusAcceptable: 'Aceptable',
    statusAcceptableSub: 'Regular',
    statusGood: 'Bueno',
    statusGoodSub: 'Bien',
    statusExcellent: 'Excelente',
    statusExcellentSub: 'Perfecto',
    // Foto
    btnTakePhoto: 'Tomar / Adjuntar Foto',
    // Envío
    btnSubmit: 'Registrar Pieza',
    // Escáner modal
    scannerTitle: 'Escanear Código',
    scannerHint: 'Apunta la cámara al código de barras',
    btnCloseScanner: 'Cancelar',
    // Errores de validación
    errorOrderId: 'El ID de Pedido es obligatorio',
    errorDealer: 'Selecciona un dealer',
    errorOperator: 'El nombre del operario es obligatorio',
    errorStatus: 'Selecciona el estado de la pieza',
    errorPhoto: 'La foto de evidencia es obligatoria',
    errorBarcode: 'Escanea o introduce un código de barras',
    // Toasts
    toastSuccess: 'Pieza registrada correctamente',
    toastError: 'Corrige los errores antes de continuar',
    toastEmailSent: 'Notificación enviada',
    // Diálogo post-registro
    confirmReset: '¿Registrar otra pieza del mismo pedido?',
    confirmResetPieces: 'pieza registrada',
    confirmResetPiecesPlural: 'piezas registradas',
    btnYes: 'Sí, continuar',
    btnNo: 'Nuevo pedido',
    // Dashboard
    dashTitle: 'Dashboard — Pedidos',
    dashFilterPlaceholder: 'Buscar pedido...',
    dashAll: 'Todos',
    dashExportCSV: 'Exportar CSV',
    dashNoData: 'No hay registros aún',
    dashParts: 'Piezas',
    dashOrders: 'Pedidos',
    dashMostFrequent: 'Estado más frecuente',
    dashOperators: 'Operarios',
    dashViewDetail: 'Ver piezas',
    dashCollapseDetail: 'Cerrar',
    dashExportOrder: 'Exportar pedido',
    // Columnas de la tabla
    colOrderId: 'Pedido',
    colDealer: 'Dealer',
    colOperator: 'Operario',
    colDate: 'Fecha',
    colBarcode: 'Código',
    colStatus: 'Estado',
    colPhoto: 'Foto',
    colActions: 'Acciones',
    btnDelete: 'Eliminar',
    confirmDelete: '¿Eliminar este registro?',
    // Configuración
    settingsTitle: 'Configuración',
    settingsEmailTitle: 'Destinatarios de Email',
    settingsEmailHint: 'Emails separados por coma',
    settingsEmailPlaceholder: 'email@empresa.com, otro@empresa.com',
    settingsDealersTitle: 'Lista de Dealers',
    settingsDealersHint: 'Dealers separados por coma',
    settingsDealersPlaceholder: 'A, B, C, D',
    settingsSave: 'Guardar Configuración',
    settingsSaved: 'Configuración guardada',
    settingsClearData: 'Eliminar todos los registros',
    settingsClearConfirm: '¿Borrar todos los registros? Esta acción no se puede deshacer.',
    settingsDataCleared: 'Registros eliminados',
    settingsClearDesc: 'Esta acción elimina todos los registros almacenados localmente en este dispositivo.',
    btnBack: '← Volver',
  },
  en: {
    appTitle: 'Warehouse Registry',
    navDashboard: 'Dashboard',
    navSettings: 'Settings',
    sectionControl: 'Order Control',
    sectionProduct: 'Part Identification',
    sectionStatus: 'Part Status',
    sectionPhoto: 'Visual Evidence',
    labelOrderId: 'Order ID',
    placeholderOrderId: 'e.g: ORD-2024-001',
    labelDealer: 'Dealer / Supplier',
    selectDealer: '-- Select --',
    labelOperator: 'Operator',
    placeholderOperator: 'Operator name',
    labelDate: 'Date',
    btnScan: 'Scan Barcode',
    btnManualEntry: 'Manual Entry',
    labelManualBarcode: 'Barcode (Manual)',
    placeholderManualBarcode: 'Enter barcode manually',
    statusCritical: 'Critical',
    statusCriticalSub: 'Very bad',
    statusDamaged: 'Damaged',
    statusDamagedSub: 'Bad',
    statusAcceptable: 'Acceptable',
    statusAcceptableSub: 'Fair',
    statusGood: 'Good',
    statusGoodSub: 'Well',
    statusExcellent: 'Excellent',
    statusExcellentSub: 'Perfect',
    btnTakePhoto: 'Take / Attach Photo',
    btnSubmit: 'Register Part',
    scannerTitle: 'Scan Barcode',
    scannerHint: 'Point the camera at the barcode',
    btnCloseScanner: 'Cancel',
    errorOrderId: 'Order ID is required',
    errorDealer: 'Please select a dealer',
    errorOperator: 'Operator name is required',
    errorStatus: 'Please select a status',
    errorPhoto: 'Photo evidence is required',
    errorBarcode: 'Please scan or enter a barcode',
    toastSuccess: 'Part registered successfully',
    toastError: 'Please fix the errors before continuing',
    toastEmailSent: 'Notification sent',
    confirmReset: 'Register another part for the same order?',
    confirmResetPieces: 'part registered',
    confirmResetPiecesPlural: 'parts registered',
    btnYes: 'Yes, continue',
    btnNo: 'New order',
    dashTitle: 'Dashboard — Orders',
    dashFilterPlaceholder: 'Search order...',
    dashAll: 'All',
    dashExportCSV: 'Export CSV',
    dashNoData: 'No records yet',
    dashParts: 'Parts',
    dashOrders: 'Orders',
    dashMostFrequent: 'Most frequent status',
    dashOperators: 'Operators',
    dashViewDetail: 'View parts',
    dashCollapseDetail: 'Collapse',
    dashExportOrder: 'Export order',
    colOrderId: 'Order',
    colDealer: 'Dealer',
    colOperator: 'Operator',
    colDate: 'Date',
    colBarcode: 'Barcode',
    colStatus: 'Status',
    colPhoto: 'Photo',
    colActions: 'Actions',
    btnDelete: 'Delete',
    confirmDelete: 'Delete this record?',
    settingsTitle: 'Settings',
    settingsEmailTitle: 'Email Recipients',
    settingsEmailHint: 'Emails separated by comma',
    settingsEmailPlaceholder: 'email@company.com, other@company.com',
    settingsDealersTitle: 'Dealer List',
    settingsDealersHint: 'Dealers separated by comma',
    settingsDealersPlaceholder: 'A, B, C, D',
    settingsSave: 'Save Settings',
    settingsSaved: 'Settings saved',
    settingsClearData: 'Delete all records',
    settingsClearConfirm: 'Delete all records? This action cannot be undone.',
    settingsDataCleared: 'Records deleted',
    settingsClearDesc: 'This action deletes all records stored locally on this device.',
    btnBack: '← Back',
  },
  fr: {
    appTitle: 'Registre Entrepôt',
    navDashboard: 'Tableau de bord',
    navSettings: 'Config',
    sectionControl: 'Contrôle Commande',
    sectionProduct: 'Identification Pièce',
    sectionStatus: 'État de la Pièce',
    sectionPhoto: 'Preuve Visuelle',
    labelOrderId: 'ID Commande',
    placeholderOrderId: 'Ex: CMD-2024-001',
    labelDealer: 'Fournisseur',
    selectDealer: '-- Sélectionner --',
    labelOperator: 'Opérateur',
    placeholderOperator: "Nom de l'opérateur",
    labelDate: 'Date',
    btnScan: 'Scanner Code-Barres',
    btnManualEntry: 'Saisie Manuelle',
    labelManualBarcode: 'Code-Barres (Manuel)',
    placeholderManualBarcode: 'Saisir le code manuellement',
    statusCritical: 'Critique',
    statusCriticalSub: 'Très mauvais',
    statusDamaged: 'Endommagé',
    statusDamagedSub: 'Mauvais',
    statusAcceptable: 'Acceptable',
    statusAcceptableSub: 'Moyen',
    statusGood: 'Bon',
    statusGoodSub: 'Bien',
    statusExcellent: 'Excellent',
    statusExcellentSub: 'Parfait',
    btnTakePhoto: 'Prendre / Joindre Photo',
    btnSubmit: 'Enregistrer Pièce',
    scannerTitle: 'Scanner le Code',
    scannerHint: 'Pointez la caméra vers le code-barres',
    btnCloseScanner: 'Annuler',
    errorOrderId: "L'ID commande est obligatoire",
    errorDealer: 'Veuillez sélectionner un fournisseur',
    errorOperator: "Le nom de l'opérateur est obligatoire",
    errorStatus: 'Veuillez sélectionner un état',
    errorPhoto: 'La photo de preuve est obligatoire',
    errorBarcode: 'Veuillez scanner ou saisir un code-barres',
    toastSuccess: 'Pièce enregistrée avec succès',
    toastError: 'Corrigez les erreurs avant de continuer',
    toastEmailSent: 'Notification envoyée',
    confirmReset: 'Enregistrer une autre pièce pour la même commande?',
    confirmResetPieces: 'pièce enregistrée',
    confirmResetPiecesPlural: 'pièces enregistrées',
    btnYes: 'Oui, continuer',
    btnNo: 'Nouvelle commande',
    dashTitle: 'Tableau de bord — Commandes',
    dashFilterPlaceholder: 'Rechercher commande...',
    dashAll: 'Tous',
    dashExportCSV: 'Exporter CSV',
    dashNoData: 'Aucun enregistrement',
    dashParts: 'Pièces',
    dashOrders: 'Commandes',
    dashMostFrequent: 'État le plus fréquent',
    dashOperators: 'Opérateurs',
    dashViewDetail: 'Voir les pièces',
    dashCollapseDetail: 'Réduire',
    dashExportOrder: 'Exporter commande',
    colOrderId: 'Commande',
    colDealer: 'Fournisseur',
    colOperator: 'Opérateur',
    colDate: 'Date',
    colBarcode: 'Code-Barres',
    colStatus: 'État',
    colPhoto: 'Photo',
    colActions: 'Actions',
    btnDelete: 'Supprimer',
    confirmDelete: 'Supprimer cet enregistrement?',
    settingsTitle: 'Paramètres',
    settingsEmailTitle: 'Destinataires Email',
    settingsEmailHint: 'Emails séparés par virgule',
    settingsEmailPlaceholder: 'email@entreprise.com, autre@entreprise.com',
    settingsDealersTitle: 'Liste des Fournisseurs',
    settingsDealersHint: 'Fournisseurs séparés par virgule',
    settingsDealersPlaceholder: 'A, B, C, D',
    settingsSave: 'Enregistrer Paramètres',
    settingsSaved: 'Paramètres sauvegardés',
    settingsClearData: 'Supprimer tous les enregistrements',
    settingsClearConfirm: "Supprimer tous les enregistrements? Cette action est irréversible.",
    settingsDataCleared: 'Données effacées',
    settingsClearDesc: "Cette action supprime tous les enregistrements stockés localement sur cet appareil.",
    btnBack: '← Retour',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.es;

// ── Hook ────────────────────────────────────────────────────────────────────
export function useTranslation() {
  const [lang, setLangState] = useState<Lang>(
    DB.getSettings().language || 'es'
  );

  useEffect(() => {
    const handleSettingsUpdate = () => {
      const newLang = DB.getSettings().language;
      if (newLang !== lang) setLangState(newLang);
    };
    window.addEventListener('settings-updated', handleSettingsUpdate);
    return () =>
      window.removeEventListener('settings-updated', handleSettingsUpdate);
  }, [lang]);

  const setLang = useCallback(
    (newLang: Lang) => {
      const settings = DB.getSettings();
      DB.saveSettings({ ...settings, language: newLang });
      setLangState(newLang);
      document.documentElement.lang = newLang;
    },
    []
  );

  /** Devuelve la cadena traducida para la clave dada, con fallback a ES */
  const t = useCallback(
    (key: TranslationKey): string => {
      const dict = TRANSLATIONS[lang] as Record<TranslationKey, string>;
      return dict[key] ?? (TRANSLATIONS.es as Record<TranslationKey, string>)[key] ?? key;
    },
    [lang]
  );

  return { t, lang, setLang };
}
