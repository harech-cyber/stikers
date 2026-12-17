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
  readonly solidBgQuickAction: string;
  readonly manualEditAction: string;
  readonly panToolLabel: string;
  readonly stickerBorderTitle: string;
  readonly borderNone: string;
  readonly quickEditSticker: string;
  readonly smartEraseToolLabel: string;
  readonly labMoreOptionsAction: string;
  readonly overflowAdvisorTitle: string;
  readonly overflowRequestedLabel: string;
  readonly overflowMaxFitLabel: string;
  readonly overflowSinglePageMaxLabel: string;
  readonly overflowApplyFitAction: string;
  readonly overflowMoveSheetAction: string;
  readonly overflowRemoveSmallestAction: string;
  readonly enlargeSavedHint: string;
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
    inspectorStyle: 'الحواف',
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
    solidBgQuickAction: 'إزالة فورية',
    manualEditAction: 'تعديل يدوي',
    panToolLabel: 'تحريك',
    stickerBorderTitle: 'حافة الستيكر البيضاء',
    borderNone: 'بدون',
    quickEditSticker: 'ضبط الحواف والمقاس',
    smartEraseToolLabel: 'ممحاة ذكية',
    labMoreOptionsAction: 'حواف',
    overflowAdvisorTitle: 'المقاس المكبّر لا يتسع مع البقية في ورقة واحدة',
    overflowRequestedLabel: 'المقاس الذي اخترته',
    overflowMaxFitLabel: 'أقصى مقاس متاح مع كل الملصقات',
    overflowSinglePageMaxLabel: 'أقصى مساحة للورقة الواحدة',
    overflowApplyFitAction: 'تطبيق {w}×{h} مم',
    overflowMoveSheetAction: 'نقل الزائد ({n}) لورقة 2',
    overflowRemoveSmallestAction: 'حذف {n} ملصق صغير',
    enlargeSavedHint: 'تم الحفاظ على مقاسك وترتيب البقية حوله',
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
    inspectorStyle: 'Edges',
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
    solidBgQuickAction: 'Fast Solid',
    manualEditAction: 'Manual Edit',
    panToolLabel: 'Pan',
    stickerBorderTitle: 'Sticker White Border',
    borderNone: 'None',
    quickEditSticker: 'Border & Size',
    smartEraseToolLabel: 'Smart Erase',
    labMoreOptionsAction: 'Edges',
    overflowAdvisorTitle: 'Enlarged sticker does not fit on 1 sheet with all others',
    overflowRequestedLabel: 'Requested size',
    overflowMaxFitLabel: 'Max fit with all stickers',
    overflowSinglePageMaxLabel: 'Single page limit',
    overflowApplyFitAction: 'Use {w}×{h} mm',
    overflowMoveSheetAction: 'Move {n} extra to Sheet 2',
    overflowRemoveSmallestAction: 'Remove {n} small item',
    enlargeSavedHint: 'Kept your enlarged size and arranged others around it',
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
    inspectorStyle: 'Bords',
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
    solidBgQuickAction: 'Fond uni',
    manualEditAction: 'Retouche',
    panToolLabel: 'Déplacer',
    stickerBorderTitle: 'Bordure blanche',
    borderNone: 'Sans',
    quickEditSticker: 'Bordure & Taille',
    smartEraseToolLabel: 'Gomme smart',
    labMoreOptionsAction: 'Bords',
    overflowAdvisorTitle: 'Le sticker agrandi dépasse une seule page avec les autres',
    overflowRequestedLabel: 'Taille demandée',
    overflowMaxFitLabel: 'Taille max avec tous',
    overflowSinglePageMaxLabel: 'Limite page unique',
    overflowApplyFitAction: 'Appliquer {w}×{h} mm',
    overflowMoveSheetAction: 'Mettre {n} sur page 2',
    overflowRemoveSmallestAction: 'Retirer {n} petit sticker',
    enlargeSavedHint: 'Taille agrandie conservée, autres réorganisés autour',
  },
};

export function getUiCopy(locale: SupportedLocale): UiCopy {
  return UI_COPY[locale];
}
