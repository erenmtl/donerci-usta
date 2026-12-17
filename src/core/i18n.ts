// ============================================================================
// ÇOKLU DİL VE YERELLEŞTİRME MOTORU (src/core/i18n.ts)
// Türkçe ('tr') <-> İngilizce ('en') anlık ve kayıpsız çift yönlü çeviri sağlar.
// ============================================================================

import { EN_EXACT_DICTIONARY, EN_PHRASE_PAIRS } from '../data/translations_en.ts';
import { NativeIOS } from './NativeIOS.ts';

export type SupportedLang = 'tr' | 'en';

const LANG_STORAGE_KEY = 'donerci_usta_lang';

export class I18n {
  private static currentLang: SupportedLang = I18n.loadInitialLang();

  private static loadInitialLang(): SupportedLang {
    try {
      const saved = globalThis.localStorage?.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'tr') return saved;
    } catch {
      // ignore
    }
    return 'tr';
  }

  public static getLang(): SupportedLang {
    return this.currentLang;
  }

  public static setLang(lang: SupportedLang): void {
    this.currentLang = lang;
    try {
      globalThis.localStorage?.setItem(LANG_STORAGE_KEY, lang);
      NativeIOS.mirrorSaveToNative(LANG_STORAGE_KEY, lang);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('lang', lang);
      }
    } catch {
      // ignore
    }
  }

  public static toggleLang(): SupportedLang {
    const next: SupportedLang = this.currentLang === 'tr' ? 'en' : 'tr';
    this.setLang(next);
    return next;
  }

  /**
   * Doğrudan çift dilli metin yardımcısı
   */
  public static t(trText: string, enText?: string): string {
    if (this.currentLang === 'tr') return trText;
    if (enText) return enText;
    return this.translateString(trText);
  }

  /**
   * Tek bir metin dizgesini Türkçe -> İngilizce sözlük ve dinamik kurallarla çevirir.
   */
  public static translateString(raw: string): string {
    if (this.currentLang === 'tr' || !raw) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;

    // 1. Tam eşleşme kontrolü
    const exact = EN_EXACT_DICTIONARY[trimmed];
    if (exact) {
      return raw.replace(trimmed, exact);
    }

    let out = raw;

    // 2. Uzun kalıp çiftleri
    for (const [trPhrase, enPhrase] of EN_PHRASE_PAIRS) {
      if (out.includes(trPhrase)) {
        out = out.split(trPhrase).join(enPhrase);
      }
    }

    // 3. Tam sözlükteki anahtarları alt-ifade olarak da uygula (en az 10 karakterli olanlar)
    for (const trKey of Object.keys(EN_EXACT_DICTIONARY)) {
      if (trKey.length >= 10 && out.includes(trKey)) {
        out = out.split(trKey).join(EN_EXACT_DICTIONARY[trKey]);
      }
    }

    // 4. Dinamik parametrik kalıplar (Gün X, Yıl X, Kademe X, Seviye X, X Şube, X Müşteri vb.)
    out = out
      .replace(/\bGün\s+(\d+)/g, 'Day $1')
      .replace(/\bYıl\s+(\d+)/g, 'Year $1')
      .replace(/\bKademe\s+(\d+)/g, 'Tier $1')
      .replace(/\bSeviye\s+(\d+)/g, 'Level $1')
      .replace(/(\d+)\s+Şube\b/g, '$1 Branches')
      .replace(/(\d+)\s+İlçe\b/g, '$1 Districts')
      .replace(/(\d+)\s+Kişi\b/g, '$1 People')
      .replace(/(\d+)\s+Koltuk\b/g, '$1 Seats')
      .replace(/(\d+)\s+Adet\b/g, '$1 Units')
      .replace(/(\d+)\s+Servis\b/g, '$1 Served')
      .replace(/(\d+)\s+Kaçan\b/g, '$1 Lost')
      .replace(/(\d+)\s+Kurulu\b/g, '$1 Installed')
      .replace(/(\d+)\s+Karar\b/g, '$1 Decisions')
      .replace(/(\d+)\s+Alarm\b/g, '$1 Alerts')
      .replace(/(\d+)\s+Yönetici\b/g, '$1 Managers')
      .replace(/(\d+)\s+Bayi\b/g, '$1 Franchises')
      .replace(/\/gün\b/g, '/day')
      .replace(/\/ay\b/g, '/mo')
      .replace(/\bMerkez\)/g, 'HQ)')
      .replace(/\bŞehir:/g, 'City:')
      .replace(/\bMahalle:/g, 'District:')
      .replace(/\bÜlke:/g, 'National:')
      .replace(/\bBölge:/g, 'Region:')
      .replace(/\bDurum:/g, 'Status:')
      .replace(/\bAçılış Maliyeti:/g, 'Opening Cost:')
      .replace(/\bGünlük Kira:/g, 'Daily Rent:')
      .replace(/\bMüşteri Potansiyeli:/g, 'Customer Potential:')
      .replace(/\bKira Çarpanı:/g, 'Rent Multiplier:')
      .replace(/\bBaz Ev Kirası:/g, 'Base Home Rent:')
      .replace(/\bBorç:/g, 'Debt:')
      .replace(/\bÖdül:/g, 'Reward:')
      .replace(/\bİlerleme:/g, 'Progress:');

    return out;
  }

  /**
   * Bir DOM ağacındaki tüm metin düğümlerini ve tooltip/title özniteliklerini
   * seçili dile ('tr' | 'en') kayıpsız olarak çevirir.
   */
  public static translateDOM(root: HTMLElement | null): void {
    if (!root || typeof document === 'undefined') return;
    const isEn = this.currentLang === 'en';

    // 1. Metin düğümleri (Text nodes)
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const parentTag = node.parentElement?.tagName;
      if (parentTag !== 'SCRIPT' && parentTag !== 'STYLE') {
        const anyNode = node as any;
        if (isEn) {
          if (anyNode.__origTr === undefined || anyNode.__lastEn !== node.nodeValue) {
            anyNode.__origTr = node.nodeValue || '';
          }
          const translated = this.translateString(anyNode.__origTr);
          anyNode.__lastEn = translated;
          if (node.nodeValue !== translated) {
            node.nodeValue = translated;
          }
        } else if (anyNode.__origTr !== undefined) {
          if (node.nodeValue !== anyNode.__origTr) {
            node.nodeValue = anyNode.__origTr;
          }
        }
      }
      node = walker.nextNode();
    }

    // 2. Öznitelikler (title, placeholder, data-chart-tip-title, data-chart-tip-lines)
    const attrs = ['title', 'placeholder', 'data-chart-tip-title', 'data-chart-tip-lines'];
    const selector = attrs.map((a) => `[${a}]`).join(',');
    root.querySelectorAll(selector).forEach((el) => {
      const anyEl = el as any;
      if (!anyEl.__origAttrs) anyEl.__origAttrs = {};
      for (const attr of attrs) {
        const val = el.getAttribute(attr);
        if (!val) continue;
        if (isEn) {
          if (anyEl.__origAttrs[attr] === undefined || anyEl.__origAttrs[attr + '_en'] !== val) {
            anyEl.__origAttrs[attr] = val;
          }
          const trVal = anyEl.__origAttrs[attr];
          const enVal = this.translateString(trVal);
          anyEl.__origAttrs[attr + '_en'] = enVal;
          if (val !== enVal) {
            el.setAttribute(attr, enVal);
          }
        } else if (anyEl.__origAttrs[attr] !== undefined) {
          if (val !== anyEl.__origAttrs[attr]) {
            el.setAttribute(attr, anyEl.__origAttrs[attr]);
          }
        }
      }
    });
  }
}
