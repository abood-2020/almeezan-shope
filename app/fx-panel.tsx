'use client';
import {useEffect, useState} from 'react';
import {ArrowLeftRight, Check, ChevronDown, ChevronUp, Coins, Edit3, Plus, RefreshCw, Settings2} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '@/components/ui/dialog';
import {api, apiError} from './api';

export type PairInfo = {
  id: number;
  source: string;
  target: string;
  key: string;
  label: string;
  mode: 'auto' | 'manual';
  rate: string | null;
  manual_rate: string | null;
  is_active: boolean;
};

type HistoryRow = {
  date: string;
  rates?: Record<string, string | null>;
  usd_cny?: string;
  usd_ils?: string;
  provider?: string;
  fetched_at?: string;
};

type HistoryPage = {
  count: number;
  page: number;
  page_size: number;
  pages: number;
  from: string;
  to: string;
  pairs?: PairInfo[];
  results: HistoryRow[];
};

type CurrencyItem = {
  code: string;
  name: string;
  name_ar?: string;
  name_en?: string;
  symbol: string;
  is_active?: boolean;
};

type ExchangeRateRecord = {
  id: number;
  source: string;
  target: string;
  rate: string;
  mode: 'auto' | 'manual';
  manual_rate: string | null;
  is_active: boolean;
  sort_order?: number;
  updated_at: string;
};

const START = '2026-01-01';

const AR_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const EN_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function formatFxDate(value: string | null | undefined, en: boolean) {
  if (!value) return en ? 'Not available' : 'غير متوفر';
  const raw = value.split('T')[0];
  const parts = raw.split('-');
  if (parts.length !== 3) return value;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  if (!year || !month || !day) return value;
  const d = new Date(year, month - 1, day);
  const weekday = en ? EN_WEEKDAYS[d.getDay()] : AR_WEEKDAYS[d.getDay()];
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${dd}/${mm}/${year} — ${weekday}`;
}

function formatRate(val: unknown): string {
  if (val == null || val === '') return '—';
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '—';
  return num.toFixed(2);
}

export default function FxPanel({en, onCurrencyChange}: {en: boolean; onCurrencyChange?: () => void}) {
  const t = (ar: string, english: string) => (en ? english : ar);

  const [history, setHistory] = useState<HistoryPage | null>(null);
  const [currencies, setCurrencies] = useState<CurrencyItem[]>([]);
  const [pairs, setPairs] = useState<PairInfo[]>([]);
  const [rawExchangeRates, setRawExchangeRates] = useState<ExchangeRateRecord[]>([]);

  const [busy, setBusy] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [page, setPage] = useState(1);
  const [exact, setExact] = useState('');
  const [from, setFrom] = useState(START);
  const [to, setTo] = useState('');
  const [filterError, setFilterError] = useState('');

  // Modals state
  const [showAddCurrency, setShowAddCurrency] = useState(false);
  const [showAddPair, setShowAddPair] = useState(false);
  const [showManagePairs, setShowManagePairs] = useState(false);
  const [editingPair, setEditingPair] = useState<ExchangeRateRecord | null>(null);

  // New currency form
  const [currCode, setCurrCode] = useState('');
  const [currNameAr, setCurrNameAr] = useState('');
  const [currNameEn, setCurrNameEn] = useState('');
  const [currSymbol, setCurrSymbol] = useState('');
  const [currActive, setCurrActive] = useState(true);
  const [currencySaving, setCurrencySaving] = useState(false);

  // New pair form
  const [pairSource, setPairSource] = useState('USD');
  const [pairTarget, setPairTarget] = useState('CNY');
  const [pairMode, setPairMode] = useState<'auto' | 'manual'>('auto');
  const [pairManualRate, setPairManualRate] = useState('');
  const [pairActive, setPairActive] = useState(true);
  const [pairSaving, setPairSaving] = useState(false);

  const loadCurrencies = async () => {
    const res = await api<CurrencyItem[]>('/api/admin/currencies/');
    if (res.ok && Array.isArray(res.data)) {
      setCurrencies(res.data);
    }
  };

  const loadExchangeRates = async () => {
    const res = await api<ExchangeRateRecord[]>('/api/admin/exchange-rates/');
    if (res.ok && Array.isArray(res.data)) {
      setRawExchangeRates(res.data);
    }
  };

  const loadHistory = async (nextPage = page, filters = {exact, from, to}) => {
    if (filters.from && filters.to && filters.from > filters.to) {
      setFilterError(t('تاريخ البداية بعد تاريخ النهاية', 'From date is after to date'));
      return;
    }
    setFilterError('');
    const params = new URLSearchParams({page: String(nextPage), from: filters.from || START});
    if (filters.to) params.set('to', filters.to);
    if (filters.exact) params.set('date', filters.exact);

    const result = await api<HistoryPage>(`/api/admin/fx/history/?${params.toString()}`);
    if (!result.ok) {
      setHistoryError(t('تعذر تحميل سجل أسعار الصرف', 'Could not load exchange-rate history'));
      return;
    }
    setHistoryError('');
    setHistory(result.data);
    setPage(result.data.page);
    if (result.data.pairs) {
      setPairs(result.data.pairs);
    }
    if (!filters.to && result.data.to) setTo(result.data.to);
  };

  useEffect(() => {
    void loadCurrencies();
    void loadExchangeRates();
    void loadHistory(1);
  }, []);

  const refreshNow = async () => {
    setBusy(true);
    const result = await api<{ok: boolean; error?: string}>('/api/admin/fx/refresh/', {method: 'POST'});
    setBusy(false);
    if (!result.ok) {
      toast.error(t('تعذر تحديث الأسعار. بقيت آخر أسعار صحيحة.', 'The refresh failed. The last valid rates are still in use.'));
      return;
    }
    toast.success(t('تم تحديث أسعار الصرف بنجاح', 'Exchange rates refreshed successfully'));
    await Promise.all([loadHistory(1), loadExchangeRates(), loadCurrencies()]);
  };

  const applyFilters = (next: {exact?: string; from?: string; to?: string}) => {
    const filters = {exact: next.exact ?? exact, from: next.from ?? from, to: next.to ?? to};
    setExact(filters.exact);
    setFrom(filters.from);
    setTo(filters.to);
    setPage(1);
    void loadHistory(1, filters);
  };

  // Reorder currency pairs
  const handleMovePair = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= rawExchangeRates.length) return;

    const nextList = [...rawExchangeRates];
    const temp = nextList[index];
    nextList[index] = nextList[targetIndex];
    nextList[targetIndex] = temp;

    // Optimistically update local list
    setRawExchangeRates(nextList);

    const ids = nextList.map(r => r.id);
    const res = await api('/api/admin/exchange-rates/reorder/', {
      method: 'POST',
      body: JSON.stringify({ids}),
    });

    if (!res.ok) {
      toast.error(apiError(res.data, t('تعذر حفظ ترتيب أزواج العملات', 'Could not save pair ordering')));
      await loadExchangeRates();
      return;
    }

    toast.success(t('تم تحديث ترتيب العرض بنجاح', 'Display order updated'));
    await Promise.all([loadExchangeRates(), loadHistory(page)]);
  };

  // Submit Add Currency
  const handleAddCurrency = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = currCode.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) {
      toast.error(t('رمز العملة يجب أن يتكون من 3 أحرف إنجليزية', 'Currency code must be 3 English letters'));
      return;
    }
    if (currencies.some(c => c.code === code)) {
      toast.error(t('رمز العملة موجود بالفعل', 'Currency code already exists'));
      return;
    }
    setCurrencySaving(true);
    const body = {
      code,
      name: currNameAr.trim() || currNameEn.trim() || code,
      name_ar: currNameAr.trim(),
      name_en: currNameEn.trim(),
      symbol: currSymbol.trim() || code,
      is_active: currActive,
    };
    const res = await api('/api/admin/currencies/', {method: 'POST', body: JSON.stringify(body)});
    setCurrencySaving(false);
    if (!res.ok) {
      toast.error(apiError(res.data, t('تعذر إضافة العملة', 'Could not add currency')));
      return;
    }
    toast.success(t('تمت إضافة العملة بنجاح', 'Currency added successfully'));
    setShowAddCurrency(false);
    setCurrCode('');
    setCurrNameAr('');
    setCurrNameEn('');
    setCurrSymbol('');
    setCurrActive(true);
    await loadCurrencies();
    if (onCurrencyChange) onCurrencyChange();
  };

  // Submit Add Currency Pair
  const handleAddPair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pairSource === pairTarget) {
      toast.error(t('العملة المصدر والهدف يجب أن تكونا مختلفتين', 'Source and target currencies must be different'));
      return;
    }
    if (rawExchangeRates.some(r => r.source === pairSource && r.target === pairTarget)) {
      toast.error(t('زوج العملات هذا مسجل بالفعل. يمكنك تعديله من إدارة وترتيب الأزواج.', 'This currency pair already exists. You can edit it under Manage Pairs.'));
      return;
    }
    if (pairMode === 'manual') {
      const val = parseFloat(pairManualRate);
      if (Number.isNaN(val) || val <= 0) {
        toast.error(t('أدخل سعر صرف يدوي صالح أكبر من الصفر', 'Enter a valid manual rate greater than zero'));
        return;
      }
    }
    setPairSaving(true);
    const body: Record<string, unknown> = {
      source: pairSource,
      target: pairTarget,
      mode: pairMode,
      is_active: pairActive,
      sort_order: rawExchangeRates.length,
    };
    if (pairMode === 'manual') {
      body.manual_rate = parseFloat(pairManualRate).toFixed(8);
      body.rate = body.manual_rate;
    }
    const res = await api('/api/admin/exchange-rates/', {method: 'POST', body: JSON.stringify(body)});
    setPairSaving(false);
    if (!res.ok) {
      toast.error(apiError(res.data, t('تعذر إضافة زوج العملات', 'Could not add currency pair')));
      return;
    }
    toast.success(t('تمت إضافة زوج العملات بنجاح', 'Currency pair added successfully'));
    setShowAddPair(false);
    setPairManualRate('');
    setPairMode('auto');
    setPairActive(true);
    await Promise.all([loadExchangeRates(), loadHistory(1)]);
  };

  // Toggle active state for an existing pair
  const togglePairActive = async (pairRecord: ExchangeRateRecord) => {
    const nextState = !pairRecord.is_active;
    const res = await api(`/api/admin/exchange-rates/${pairRecord.id}/`, {
      method: 'PATCH',
      body: JSON.stringify({is_active: nextState}),
    });
    if (!res.ok) {
      toast.error(apiError(res.data, t('تعذر تحديث حالة الزوج', 'Could not update pair status')));
      return;
    }
    toast.success(nextState ? t('تم إظهار الزوج في الجدول', 'Pair visible in table') : t('تم إخفاء الزوج من الجدول', 'Pair hidden from table'));
    await Promise.all([loadExchangeRates(), loadHistory(1)]);
  };

  // Save edit for existing pair
  const handleSavePairEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPair) return;
    if (editingPair.mode === 'manual') {
      const val = parseFloat(String(editingPair.manual_rate || ''));
      if (Number.isNaN(val) || val <= 0) {
        toast.error(t('أدخل سعر صرف يدوي صالح أكبر من الصفر', 'Enter a valid manual rate greater than zero'));
        return;
      }
    }
    const body: Record<string, unknown> = {
      mode: editingPair.mode,
      is_active: editingPair.is_active,
    };
    if (editingPair.mode === 'manual' && editingPair.manual_rate) {
      body.manual_rate = parseFloat(editingPair.manual_rate).toFixed(8);
      body.rate = body.manual_rate;
    }
    const res = await api(`/api/admin/exchange-rates/${editingPair.id}/`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast.error(apiError(res.data, t('تعذر حفظ تعديل الزوج', 'Could not save pair changes')));
      return;
    }
    toast.success(t('تم حفظ تعديل زوج العملات', 'Pair changes saved'));
    setEditingPair(null);
    await Promise.all([loadExchangeRates(), loadHistory(1)]);
  };

  // Active columns for dynamic table
  const activePairs = (history?.pairs || pairs).filter(p => p.is_active);

  const count = history?.count || 0;
  const size = history?.page_size || 30;
  const startRow = count ? (page - 1) * size + 1 : 0;
  const endRow = count ? Math.min(page * size, count) : 0;

  return (
    <section className="fx-redesign-container" dir={en ? 'ltr' : 'rtl'}>
      {/* 1.2 Toolbar */}
      <div className="fx-toolbar-card">
        <div className="fx-toolbar-actions">
          <Button
            type="button"
            className="btn primary"
            disabled={busy}
            onClick={() => void refreshNow()}
            title={t('جلب أحدث أسعار صرف من المصدر', 'Fetch latest FX rates from provider')}
          >
            <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
            {busy ? t('جارٍ التحديث…', 'Refreshing…') : t('تحديث الآن', 'Refresh Now')}
          </Button>

          <Button
            type="button"
            className="btn light"
            onClick={() => setShowAddCurrency(true)}
            title={t('إضافة عملة جديدة مدعومة', 'Add a supported currency')}
          >
            <Coins size={16} />
            {t('إضافة عملة', 'Add Currency')}
          </Button>

          <Button
            type="button"
            className="btn light"
            onClick={() => setShowAddPair(true)}
            title={t('إضافة زوج عملات لتتبع أسعار الصرف', 'Add currency pair to track FX rates')}
          >
            <Plus size={16} />
            <ArrowLeftRight size={16} />
            {t('إضافة زوج عملات', 'Add Currency Pair')}
          </Button>

          <Button
            type="button"
            className="btn light fx-manage-btn"
            onClick={() => setShowManagePairs(true)}
            title={t('إدارة وترتيب وتعديل أزواج العملات المسجلة', 'Manage, reorder and configure registered currency pairs')}
          >
            <Settings2 size={16} />
            {t('إدارة وترتيب الأزواج', 'Manage & Reorder Pairs')}
            <span className="fx-badge-count">{rawExchangeRates.length}</span>
          </Button>
        </div>
      </div>

      {/* Date Filters */}
      <div className="fx-filters-card">
        <div className="fx-filters">
          <label>
            <span>{t('يوم محدد', 'Specific date')}</span>
            <input
              type="date"
              value={exact}
              onChange={event => applyFilters({exact: event.target.value})}
            />
          </label>
          <label>
            <span>{t('من تاريخ', 'From date')}</span>
            <input
              type="date"
              value={from}
              onChange={event => applyFilters({from: event.target.value})}
            />
          </label>
          <label>
            <span>{t('إلى تاريخ', 'To date')}</span>
            <input
              type="date"
              value={to}
              onChange={event => applyFilters({to: event.target.value})}
            />
          </label>
          <button
            type="button"
            className="text-button fx-reset-btn"
            onClick={() => applyFilters({exact: '', from: START, to: ''})}
          >
            {t('إعادة ضبط الفلاتر', 'Reset filters')}
          </button>
        </div>
      </div>

      {filterError && <p className="product-editor-error" role="alert">{filterError}</p>}
      {historyError && <p className="product-editor-error" role="alert">{historyError}</p>}

      {/* Dynamic Table */}
      {!historyError && history && !history.results.length && (
        <p className="trader-discounts-empty">
          {t('لا توجد أسعار صرف مسجلة في هذا النطاق الزمني.', 'No published exchange rates match this date range.')}
        </p>
      )}

      {!!history?.results.length && (
        <div className="fx-history-table-wrapper">
          <table className="fx-dynamic-table">
            <thead>
              <tr>
                <th className="fx-date-header">{t('التاريخ', 'Date')}</th>
                {activePairs.map(pair => (
                  <th key={pair.key} className="fx-pair-header">
                    <div className="fx-col-title">
                      <bdi dir="ltr" className="fx-header-pair-code">{pair.label}</bdi>
                      {pair.mode === 'manual' && (
                        <span className="fx-manual-pill">{t('يدوي', 'Manual')}</span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.results.map(row => (
                <tr key={row.date}>
                  <td className="fx-date-cell">
                    <bdi>{formatFxDate(row.date, en)}</bdi>
                  </td>
                  {activePairs.map(pair => {
                    const rowVal =
                      row.rates?.[pair.key] ??
                      (pair.key === 'USD_CNY' ? row.usd_cny : pair.key === 'USD_ILS' ? row.usd_ils : null);
                    return (
                      <td key={pair.key} className="fx-rate-cell">
                        <bdi className="fx-rate-value" dir="ltr">{formatRate(rowVal)}</bdi>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Controls */}
      <div className="fx-pager">
        <span>
          {count
            ? t(`عرض ${startRow}–${endRow} من ${count} يومًا`, `Showing ${startRow}–${endRow} of ${count} dates`)
            : t('لا سجلات', 'No records')}
        </span>
        <div className="fx-pager-buttons">
          <button
            type="button"
            className="btn light"
            disabled={page <= 1}
            onClick={() => void loadHistory(page - 1)}
          >
            {t('السابق', 'Previous')}
          </button>
          <span className="fx-page-indicator">
            <bdi>{t(`صفحة ${page} من ${history?.pages || 1}`, `Page ${page} of ${history?.pages || 1}`)}</bdi>
          </span>
          <button
            type="button"
            className="btn light"
            disabled={!history?.pages || page >= history.pages}
            onClick={() => void loadHistory(page + 1)}
          >
            {t('التالي', 'Next')}
          </button>
        </div>
      </div>

      {/* MODAL 1: Add Currency */}
      <Dialog open={showAddCurrency} onOpenChange={setShowAddCurrency}>
        <DialogContent className="fx-modal-dialog" dir={en ? 'ltr' : 'rtl'}>
          <DialogTitle>{t('إضافة عملة جديدة', 'Add New Currency')}</DialogTitle>
          <DialogDescription>
            {t(
              'أدخل رمز العملة المعياري (ISO 3-Letter) والاسم والرمز. يتم الحفاظ على العملات الحالية CNY و USD و ILS دون تعديل أسعار المنتجات الأصلية.',
              'Enter the 3-letter ISO currency code, names, and symbol. Adding a currency does not alter existing product prices.'
            )}
          </DialogDescription>
          <form onSubmit={handleAddCurrency} className="fx-modal-form">
            <div className="fx-form-row">
              <label>
                <span>{t('رمز العملة (ISO 3 أحرف)', 'Currency Code (ISO 3 letters)')}</span>
                <input
                  required
                  maxLength={3}
                  dir="ltr"
                  placeholder="EUR"
                  value={currCode}
                  onChange={e => setCurrCode(e.target.value.toUpperCase())}
                />
              </label>
              <label>
                <span>{t('الرمز المختصر', 'Symbol')}</span>
                <input
                  required
                  maxLength={8}
                  placeholder="€"
                  value={currSymbol}
                  onChange={e => setCurrSymbol(e.target.value)}
                />
              </label>
            </div>
            <div className="fx-form-row">
              <label>
                <span>{t('الاسم بالعربية', 'Arabic Name')}</span>
                <input
                  required
                  placeholder="اليورو"
                  value={currNameAr}
                  onChange={e => setCurrNameAr(e.target.value)}
                />
              </label>
              <label>
                <span>{t('الاسم بالإنجليزية', 'English Name')}</span>
                <input
                  required
                  dir="ltr"
                  placeholder="Euro"
                  value={currNameEn}
                  onChange={e => setCurrNameEn(e.target.value)}
                />
              </label>
            </div>
            <label className="fx-checkbox-label">
              <input
                type="checkbox"
                checked={currActive}
                onChange={e => setCurrActive(e.target.checked)}
              />
              <span>{t('تفعيل العملة في النظام', 'Active status')}</span>
            </label>
            <div className="fx-modal-actions">
              <Button type="button" className="btn light" onClick={() => setShowAddCurrency(false)}>
                {t('إلغاء', 'Cancel')}
              </Button>
              <Button type="submit" className="btn primary" disabled={currencySaving}>
                {currencySaving ? t('جارٍ الحفظ…', 'Saving…') : t('حفظ العملة', 'Save Currency')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Add Currency Pair */}
      <Dialog open={showAddPair} onOpenChange={setShowAddPair}>
        <DialogContent className="fx-modal-dialog fx-modal-wide" dir={en ? 'ltr' : 'rtl'}>
          <DialogTitle>{t('إضافة زوج عملات لتتبع أسعار الصرف', 'Add Tracked Currency Pair')}</DialogTitle>
          <DialogDescription>
            {t(
              'حدد العملة المصدر والهدف واختر طريقة حساب السعر (تلقائياً عبر المزود أو يدوياً بسعر مخصص).',
              'Choose source and target currencies, and select calculation mode (auto or manual override).'
            )}
          </DialogDescription>
          <form onSubmit={handleAddPair} className="fx-modal-form">
            {/* Visual Source -> Target Selector */}
            <div className="fx-pair-picker-box">
              <div className="fx-picker-col">
                <span className="fx-picker-label">{t('العملة المصدر (من)', 'Source (From)')}</span>
                <select value={pairSource} onChange={e => setPairSource(e.target.value)} className="fx-picker-select">
                  {currencies.map(c => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {en ? c.name_en || c.name : c.name_ar || c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fx-picker-arrow-wrapper">
                <div className="fx-picker-arrow-circle" title={t('تحويل إلى', 'Converts to')}>
                  <ArrowLeftRight size={18} />
                </div>
              </div>

              <div className="fx-picker-col">
                <span className="fx-picker-label">{t('العملة الهدف (إلى)', 'Target (To)')}</span>
                <select value={pairTarget} onChange={e => setPairTarget(e.target.value)} className="fx-picker-select">
                  {currencies.map(c => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {en ? c.name_en || c.name : c.name_ar || c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mode selection cards */}
            <div className="fx-mode-section">
              <span className="fx-mode-section-title">{t('وضع سعر الصرف', 'Exchange Rate Mode')}</span>
              <div className="fx-mode-grid">
                <div
                  className={`fx-mode-card ${pairMode === 'auto' ? 'selected' : ''}`}
                  onClick={() => setPairMode('auto')}
                  role="button"
                  tabIndex={0}
                >
                  <div className="fx-mode-card-top">
                    <input
                      type="radio"
                      name="pairMode"
                      value="auto"
                      checked={pairMode === 'auto'}
                      onChange={() => setPairMode('auto')}
                    />
                    <strong>{t('تلقائي (Automatic)', 'Automatic')}</strong>
                  </div>
                  <p>{t('يُحسب ويُحدث دورياً عبر Frankfurter', 'Derived and updated from Frankfurter feeds')}</p>
                </div>

                <div
                  className={`fx-mode-card ${pairMode === 'manual' ? 'selected' : ''}`}
                  onClick={() => setPairMode('manual')}
                  role="button"
                  tabIndex={0}
                >
                  <div className="fx-mode-card-top">
                    <input
                      type="radio"
                      name="pairMode"
                      value="manual"
                      checked={pairMode === 'manual'}
                      onChange={() => setPairMode('manual')}
                    />
                    <strong>{t('يدوي (Manual Override)', 'Manual Override')}</strong>
                  </div>
                  <p>{t('سعر ثابت يحدده المدير ولا يتغير بالتحديث', 'Fixed rate set by admin, immune to auto refresh')}</p>
                </div>
              </div>
            </div>

            {pairMode === 'manual' && (
              <div className="fx-manual-input-box">
                <label>
                  <span>{t('سعر الصرف اليدوي (قيمة عشرية موجبة)', 'Manual Exchange Rate (positive decimal)')}</span>
                  <input
                    required
                    type="number"
                    step="0.00000001"
                    min="0.00000001"
                    dir="ltr"
                    placeholder="2.15"
                    value={pairManualRate}
                    onChange={e => setPairManualRate(e.target.value)}
                  />
                </label>
              </div>
            )}

            <label className="fx-checkbox-label">
              <input
                type="checkbox"
                checked={pairActive}
                onChange={e => setPairActive(e.target.checked)}
              />
              <span>{t('تفعيل الزوج وعرضه كعمود في جدول التاريخ فوراً', 'Activate pair and show as column in history table')}</span>
            </label>

            <div className="fx-modal-actions">
              <Button type="button" className="btn light" onClick={() => setShowAddPair(false)}>
                {t('إلغاء', 'Cancel')}
              </Button>
              <Button type="submit" className="btn primary" disabled={pairSaving}>
                {pairSaving ? t('جارٍ الإضافة…', 'Adding…') : t('إضافة الزوج', 'Add Pair')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: Manage Currency Pairs & Reorder Columns */}
      <Dialog open={showManagePairs} onOpenChange={setShowManagePairs}>
        <DialogContent className="fx-modal-dialog fx-modal-wide" dir={en ? 'ltr' : 'rtl'}>
          <DialogTitle>{t('إدارة وترتيب أزواج العملات', 'Manage & Reorder Currency Pairs')}</DialogTitle>
          <DialogDescription>
            {t(
              'استخدم أسهم الترتيب (↑ / ↓) لتحديد ترتيب ظهور الأعمدة في الجدول. يمكنك أيضاً إخفاء أو إظهار أي زوج أو تحويله بين التلقائي واليدوي.',
              'Use up/down arrows to adjust the column order in the table. You can also hide/show pairs or switch between auto and manual.'
            )}
          </DialogDescription>

          <div className="fx-pairs-list">
            {rawExchangeRates.map((record, index) => (
              <div key={record.id} className="fx-pair-card">
                {/* Right side in RTL: Order + Pair info */}
                <div className="fx-pair-start">
                  {/* Reorder Buttons & Index */}
                  <div className="fx-pair-order-group">
                    <span className="fx-order-badge">#{index + 1}</span>
                    <div className="fx-order-arrows">
                      <button
                        type="button"
                        className="fx-order-btn"
                        disabled={index === 0}
                        onClick={() => void handleMovePair(index, 'up')}
                        title={t('تقديم الزوج للأعلى', 'Move up')}
                      >
                        <ChevronUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="fx-order-btn"
                        disabled={index === rawExchangeRates.length - 1}
                        onClick={() => void handleMovePair(index, 'down')}
                        title={t('تأخير الزوج للأسفل', 'Move down')}
                      >
                        <ChevronDown size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Pair Code */}
                  <div className="fx-pair-code-badge" dir="ltr">
                    <span className="fx-code-part">{record.source}</span>
                    <span className="fx-code-arrow">→</span>
                    <span className="fx-code-part">{record.target}</span>
                  </div>

                  {/* Mode */}
                  <span className={`fx-mode-badge ${record.mode}`}>
                    {record.mode === 'manual' ? t('يدوي', 'Manual') : t('تلقائي', 'Auto')}
                  </span>

                  {/* Current Rate */}
                  <div className="fx-pair-rate-tag">
                    <span className="fx-rate-tag-lbl">{t('السعر:', 'Rate:')}</span>
                    <bdi className="fx-rate-tag-val" dir="ltr">{formatRate(record.rate)}</bdi>
                  </div>

                  {/* Visibility Pill */}
                  <span className={`fx-pair-visibility-pill ${record.is_active ? 'visible' : 'hidden'}`}>
                    {record.is_active ? t('معروض بالجدول', 'In Table') : t('مخفي', 'Hidden')}
                  </span>
                </div>

                {/* Left side in RTL: Action buttons */}
                <div className="fx-pair-actions-group">
                  <Button
                    type="button"
                    size="sm"
                    className={`btn ${record.is_active ? 'light' : 'primary'}`}
                    onClick={() => void togglePairActive(record)}
                  >
                    {record.is_active ? t('إخفاء', 'Hide') : t('إظهار', 'Show')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="btn light"
                    onClick={() => setEditingPair(record)}
                  >
                    <Edit3 size={14} />
                    {t('تعديل', 'Edit')}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {editingPair && (
            <form onSubmit={handleSavePairEdit} className="fx-pair-edit-subform">
              <div className="fx-edit-subform-header">
                <h4>
                  {t('تعديل الزوج', 'Edit Pair')}{' '}
                  <bdi dir="ltr" className="fx-editing-code">{editingPair.source} → {editingPair.target}</bdi>
                </h4>
              </div>
              <div className="fx-form-row">
                <label>
                  <span>{t('الوضع', 'Mode')}</span>
                  <select
                    value={editingPair.mode}
                    onChange={e => setEditingPair({...editingPair, mode: e.target.value as 'auto' | 'manual'})}
                  >
                    <option value="auto">{t('تلقائي (Automatic)', 'Automatic')}</option>
                    <option value="manual">{t('يدوي (Manual Override)', 'Manual Override')}</option>
                  </select>
                </label>
                {editingPair.mode === 'manual' && (
                  <label>
                    <span>{t('السعر اليدوي', 'Manual Rate')}</span>
                    <input
                      type="number"
                      step="0.00000001"
                      min="0.00000001"
                      dir="ltr"
                      value={editingPair.manual_rate || editingPair.rate || ''}
                      onChange={e => setEditingPair({...editingPair, manual_rate: e.target.value})}
                    />
                  </label>
                )}
              </div>
              <div className="fx-modal-actions">
                <Button type="button" size="sm" className="btn light" onClick={() => setEditingPair(null)}>
                  {t('إلغاء', 'Cancel')}
                </Button>
                <Button type="submit" size="sm" className="btn primary">
                  {t('حفظ التعديل', 'Save Changes')}
                </Button>
              </div>
            </form>
          )}

          <div className="fx-modal-actions">
            <Button type="button" className="btn light" onClick={() => setShowManagePairs(false)}>
              {t('إغلاق', 'Close')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
