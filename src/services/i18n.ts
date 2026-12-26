import type { LanguageCode } from '@/types/models';

export const LANGUAGES: { code: LanguageCode; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'ar', label: 'Arabic', native: 'العربية' },
];

type Dict = {
  home: string;
  alarm: string;
  sleep: string;
  relax: string;
  hub: string;
  sleepTime: string;
  sleepDuration: string;
  bedtime: string;
  wakeUp: string;
  setAlarm: string;
  seeAll: string;
  snooze: string;
  alarmSound: string;
  nextAlarm: string;
  goodMorning: string;
  goodEvening: string;
  activeAlarms: string;
  streak: string;
  settings: string;
};

const STRINGS: Record<LanguageCode, Dict> = {
  en: {
    home: 'Home', alarm: 'Alarm', sleep: 'Sleep', relax: 'Relax', hub: 'More',
    sleepTime: 'Sleep time', sleepDuration: 'Sleep duration', bedtime: 'Bedtime', wakeUp: 'Wake Up',
    setAlarm: 'Set alarm', seeAll: 'See all', snooze: 'Snooze', alarmSound: 'Alarm Sound',
    nextAlarm: 'Next Alarm', goodMorning: 'Good morning', goodEvening: 'Good evening',
    activeAlarms: 'Active alarms', streak: 'Streak', settings: 'Settings',
  },
  es: {
    home: 'Inicio', alarm: 'Alarma', sleep: 'Sueño', relax: 'Relax', hub: 'Más',
    sleepTime: 'Tiempo de sueño', sleepDuration: 'Duración', bedtime: 'Dormir', wakeUp: 'Despertar',
    setAlarm: 'Fijar alarma', seeAll: 'Ver todo', snooze: 'Posponer', alarmSound: 'Sonido',
    nextAlarm: 'Próxima alarma', goodMorning: 'Buenos días', goodEvening: 'Buenas noches',
    activeAlarms: 'Alarmas activas', streak: 'Racha', settings: 'Ajustes',
  },
  bn: {
    home: 'হোম', alarm: 'অ্যালার্ম', sleep: 'ঘুম', relax: 'রিল্যাক্স', hub: 'আরও',
    sleepTime: 'ঘুমের সময়', sleepDuration: 'ঘুমের দৈর্ঘ্য', bedtime: 'ঘুমানোর সময়', wakeUp: 'জেগে ওঠা',
    setAlarm: 'অ্যালার্ম সেট করুন', seeAll: 'সব দেখুন', snooze: 'স্নুজ', alarmSound: 'অ্যালার্ম শব্দ',
    nextAlarm: 'পরবর্তী অ্যালার্ম', goodMorning: 'সুপ্রভাত', goodEvening: 'শুভ সন্ধ্যা',
    activeAlarms: 'সক্রিয় অ্যালার্ম', streak: 'ধারাবাহিকতা', settings: 'সেটিংস',
  },
  fr: {
    home: 'Accueil', alarm: 'Alarme', sleep: 'Sommeil', relax: 'Détente', hub: 'Plus',
    sleepTime: 'Temps de sommeil', sleepDuration: 'Durée', bedtime: 'Coucher', wakeUp: 'Réveil',
    setAlarm: 'Régler', seeAll: 'Voir tout', snooze: 'Répéter', alarmSound: 'Sonnerie',
    nextAlarm: 'Prochaine alarme', goodMorning: 'Bonjour', goodEvening: 'Bonsoir',
    activeAlarms: 'Alarmes actives', streak: 'Série', settings: 'Réglages',
  },
  ar: {
    home: 'الرئيسية', alarm: 'المنبه', sleep: 'النوم', relax: 'استرخاء', hub: 'المزيد',
    sleepTime: 'وقت النوم', sleepDuration: 'مدة النوم', bedtime: 'موعد النوم', wakeUp: 'الاستيقاظ',
    setAlarm: 'ضبط المنبه', seeAll: 'عرض الكل', snooze: 'غفوة', alarmSound: 'صوت المنبه',
    nextAlarm: 'المنبه القادم', goodMorning: 'صباح الخير', goodEvening: 'مساء الخير',
    activeAlarms: 'المنبهات النشطة', streak: 'السلسلة', settings: 'الإعدادات',
  },
};

export function t(lang: LanguageCode, key: keyof Dict): string {
  return STRINGS[lang]?.[key] ?? STRINGS.en[key];
}
