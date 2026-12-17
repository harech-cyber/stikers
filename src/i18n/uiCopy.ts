import type { SupportedLocale } from '../config';

export interface UiCopy {
  readonly themeLabel: string;
  readonly themeAuto: string;
  readonly themeLight: string;
  readonly themeDark: string;
  readonly themeToggleHint: string;
  readonly settingsTitle: string;
  readonly settingsSubtitle: string;
  readonly railHome: string;
  readonly railLibrary: string;
  readonly railProjects: string;
  readonly railLabels: string;
  readonly railBackup: string;
  readonly railSettings: string;
  readonly inspectorSize: string;
  readonly inspectorStyle: string;
  readonly inspectorArrange: string;
  readonly inspectorExport: string;
  readonly undoAction: string;
  readonly redoAction: string;
  readonly undoToastButton: string;
  readonly menuTitle: string;
  readonly trySampleStickers: string;
  readonly miniSheetLabel: string;
  readonly emptyStageAddAction: string;
  readonly backupTitle: string;
  readonly backupDesc: string;
  readonly dockPeek: string;
  readonly dockHalf: string;
  readonly dockFull: string;
}

const UI_COPY: Record<SupportedLocale, UiCopy> = {
  ar: {
    themeLabel: 'المظهر',
    themeAuto: 'تلقائي',
    themeLight: 'فاتح',
    themeDark: 'داكن',
    themeToggleHint: 'تبديل المظهر',
    settingsTitle: 'الإعدادات',
    settingsSubtitle: 'المظهر واللغة والنسخ الاحتياطي المحلي',
    railHome: 'الرئيسية',
    railLibrary: 'المكتبة',
    railProjects: 'القوالب',
    railLabels: 'الأسماء',
    railBackup: 'النسخ',
    railSettings: 'الإعدادات',
    inspectorSize: 'المقاس',
    inspectorStyle: 'الشكل',
    inspectorArrange: 'الترتيب',
    inspectorExport: 'التصدير',
    undoAction: 'تراجع',
    redoAction: 'إعادة',
    undoToastButton: 'تراجع',
    menuTitle: 'القائمة والأدوات',
    trySampleStickers: 'جرّب بملصقات تجريبية',
    miniSheetLabel: 'معاينة الورقة',
    emptyStageAddAction: 'إضافة صور',
    backupTitle: 'النسخ الاحتياطي والاستعادة',
    backupDesc: 'احفظ مشاريعك وملصقاتك في ملف ZIP واحد أو استعدها في أي وقت.',
    dockPeek: 'مصغّر',
    dockHalf: 'نصف',
    dockFull: 'كامل',
  },
  en: {
    themeLabel: 'Appearance',
    themeAuto: 'Auto',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeToggleHint: 'Switch theme',
    settingsTitle: 'Settings',
    settingsSubtitle: 'Theme, language, and local workspace backup',
    railHome: 'Home',
    railLibrary: 'Library',
    railProjects: 'Projects',
    railLabels: 'Labels',
    railBackup: 'Backup',
    railSettings: 'Settings',
    inspectorSize: 'Size',
    inspectorStyle: 'Style',
    inspectorArrange: 'Arrange',
    inspectorExport: 'Export',
    undoAction: 'Undo',
    redoAction: 'Redo',
    undoToastButton: 'Undo',
    menuTitle: 'Workspace menu',
    trySampleStickers: 'Try with sample stickers',
    miniSheetLabel: 'Mini sheet',
    emptyStageAddAction: 'Add photos',
    backupTitle: 'Backup & Restore',
    backupDesc: 'Save all projects and stickers as a single ZIP archive or restore anytime.',
    dockPeek: 'Peek',
    dockHalf: 'Half',
    dockFull: 'Full',
  },
  'pt-BR': {
    themeLabel: 'Aparência',
    themeAuto: 'Auto',
    themeLight: 'Claro',
    themeDark: 'Escuro',
    themeToggleHint: 'Alternar tema',
    settingsTitle: 'Configurações',
    settingsSubtitle: 'Tema, idioma e backup local do estúdio',
    railHome: 'Início',
    railLibrary: 'Biblioteca',
    railProjects: 'Projetos',
    railLabels: 'Etiquetas',
    railBackup: 'Backup',
    railSettings: 'Ajustes',
    inspectorSize: 'Tamanho',
    inspectorStyle: 'Estilo',
    inspectorArrange: 'Organizar',
    inspectorExport: 'Exportar',
    undoAction: 'Desfazer',
    redoAction: 'Refazer',
    undoToastButton: 'Desfazer',
    menuTitle: 'Menu do estúdio',
    trySampleStickers: 'Testar com adesivos de exemplo',
    miniSheetLabel: 'Mini folha',
    emptyStageAddAction: 'Adicionar fotos',
    backupTitle: 'Backup e Restauração',
    backupDesc: 'Salve projetos e adesivos em um arquivo ZIP único ou restaure quando quiser.',
    dockPeek: 'Resumo',
    dockHalf: 'Metade',
    dockFull: 'Cheio',
  },
  fr: {
    themeLabel: 'Apparence',
    themeAuto: 'Auto',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    themeToggleHint: 'Changer le thème',
    settingsTitle: 'Paramètres',
    settingsSubtitle: 'Thème, langue et sauvegarde locale',
    railHome: 'Accueil',
    railLibrary: 'Bibliothèque',
    railProjects: 'Projets',
    railLabels: 'Étiquettes',
    railBackup: 'Sauvegarde',
    railSettings: 'Réglages',
    inspectorSize: 'Taille',
    inspectorStyle: 'Style',
    inspectorArrange: 'Disposer',
    inspectorExport: 'Exporter',
    undoAction: 'Annuler',
    redoAction: 'Rétablir',
    undoToastButton: 'Annuler',
    menuTitle: 'Menu de l’atelier',
    trySampleStickers: 'Essayer avec des stickers d’exemple',
    miniSheetLabel: 'Mini planche',
    emptyStageAddAction: 'Ajouter photos',
    backupTitle: 'Sauvegarde & Restauration',
    backupDesc: 'Enregistrez projets et stickers dans une archive ZIP ou restaurez-la.',
    dockPeek: 'Aperçu',
    dockHalf: 'Moitié',
    dockFull: 'Plein',
  },
};

export function getUiCopy(locale: SupportedLocale): UiCopy {
  return UI_COPY[locale];
}
