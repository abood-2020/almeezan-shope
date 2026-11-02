export type ImportLang = 'ar' | 'en';

export const PRODUCT_TEMPLATE_FIELDS = [
  {key: 'Code', ar: 'كود المنتج', sample: ''},
  {key: 'Name_AR', ar: 'اسم المنتج (عربي)', sample: 'منتج جديد'},
  {key: 'Name_EN', ar: 'اسم المنتج (إنجليزي)', sample: 'New product'},
  {key: 'Category_ID', ar: 'تصنيف المنتج', sample: ''},
  {key: 'Unit_AR', ar: 'وحدة البيع (عربي)', sample: 'قطعة'},
  {key: 'Unit_EN', ar: 'وحدة البيع (إنجليزي)', sample: 'piece'},
  {key: 'Min_Qty', ar: 'الحد الأدنى للكمية', sample: 6},
  {key: 'Original_Currency', ar: 'العملة الأصلية', sample: 'CNY'},
  {key: 'Original_Price', ar: 'السعر الأصلي', sample: 100},
  {key: 'Available', ar: 'متاح', sample: 1},
  {key: 'Description_AR', ar: 'الوصف (عربي)', sample: 'وصف المنتج'},
  {key: 'Description_EN', ar: 'الوصف (إنجليزي)', sample: 'Product description'},
  {key: 'Factory_Code', ar: 'كود المصنع', sample: 'FCT-901'},
  {key: 'Factory_Name', ar: 'اسم المصنع', sample: 'مصنع الشرق'},
  {key: 'Factory_Phone', ar: 'رقم التواصل للمصنع', sample: '+8613800138000'},
  {key: 'Factory_Address', ar: 'عنوان المصنع', sample: 'Guangzhou, China'},
  {key: 'Product_Image', ar: 'صورة المنتج', sample: ''},
  {key: 'Additional_Image_1', ar: 'صورة إضافية 1', sample: ''},
  {key: 'Additional_Image_2', ar: 'صورة إضافية 2', sample: ''},
  {key: 'Additional_Image_3', ar: 'صورة إضافية 3', sample: ''},
] as const;

const LEGACY_HEADERS: Record<string, string> = {
  factory_code: 'Factory_Code',
  'factory code': 'Factory_Code',
  'كود المصنع': 'Factory_Code',
  factory_name: 'Factory_Name',
  'factory name': 'Factory_Name',
  'اسم المصنع': 'Factory_Name',
  factory_phone: 'Factory_Phone',
  'factory phone': 'Factory_Phone',
  'رقم التواصل للمصنع': 'Factory_Phone',
  'هاتف المصنع': 'Factory_Phone',
  factory_address: 'Factory_Address',
  'factory address': 'Factory_Address',
  'عنوان المصنع': 'Factory_Address',
  'product category': 'Category_ID',
  'product_category': 'Category_ID',
  'product_category': 'Category_ID',
  'تصنيف المنتج': 'Category_ID',
  'تصنيف': 'Category_ID',
  'معرف التصنيف': 'Category_ID',
  'معرّف التصنيف': 'Category_ID',
  'category': 'Category_ID',
  'category_id': 'Category_ID',
  additional_image_1: 'Additional_Image_1',
  additional_image_2: 'Additional_Image_2',
  additional_image_3: 'Additional_Image_3',
  'صورة إضافية 1': 'Additional_Image_1',
  'صورة إضافية 2': 'Additional_Image_2',
  'صورة إضافية 3': 'Additional_Image_3',
  code: 'Code',
  name_ar: 'Name_AR',
  name_en: 'Name_EN',
  category_id: 'Category_ID',
  unit_ar: 'Unit_AR',
  unit_en: 'Unit_EN',
  min_qty: 'Min_Qty',
  base_price_ils: 'Base_Price_ILS',
  price_ils: 'Base_Price_ILS',
  'السعر الأساسي (ils)': 'Base_Price_ILS',
  original_currency: 'Original_Currency',
  'العملة الأصلية': 'Original_Currency',
  original_price: 'Original_Price',
  'السعر الأصلي': 'Original_Price',
  available: 'Available',
  description_ar: 'Description_AR',
  description_en: 'Description_EN',
  product_image: 'Product_Image',
  'صورة المنتج': 'Product_Image',
};

export const productTemplateColumns = PRODUCT_TEMPLATE_FIELDS.map(field => field.key);

export function importLanguage(lang: string | null | undefined): ImportLang {
  return String(lang || '').toLowerCase().startsWith('en') ? 'en' : 'ar';
}

export function cleanHeader(value: unknown) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

export function canonicalHeader(label: unknown) {
  const text = cleanHeader(label);
  if (!text) return null;
  const field = PRODUCT_TEMPLATE_FIELDS.find(item => item.key === text || item.ar === text);
  if (field) return field.key;
  return LEGACY_HEADERS[text.toLowerCase()] || null;
}

export function templateHeaders(lang: ImportLang) {
  return PRODUCT_TEMPLATE_FIELDS.map(field => (lang === 'en' ? field.key : field.ar));
}

export function fillProductTemplate(XLSX: {utils: {json_to_sheet: Function; book_new: Function; book_append_sheet: Function}}, lang: ImportLang, sampleCategoryId?: number) {
  const headers = templateHeaders(lang);
  const categorySample = Number.isInteger(sampleCategoryId) && Number(sampleCategoryId) > 0 ? Number(sampleCategoryId) : '';
  const sample = Object.fromEntries(PRODUCT_TEMPLATE_FIELDS.map((field, index) => [headers[index], field.key === 'Category_ID' ? categorySample : field.sample]));
  const sheet = XLSX.utils.json_to_sheet([sample], {header: headers});
  sheet['!cols'] = headers.map(() => ({wch: 24}));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Data');
  if (lang !== 'en') book.Workbook = {Views: [{RTL: true}]};
  return book;
}

function phrase(lang: ImportLang, ar: string, en: string) {
  return lang === 'en' ? en : ar;
}

function fieldLabel(lang: ImportLang, key: string) {
  const field = PRODUCT_TEMPLATE_FIELDS.find(item => item.key === key);
  if (!field) return key;
  return lang === 'en' ? field.key : field.ar;
}

export type CategoryProblem = {value: string; rows: number[]};
export type ImportInspection = {rows: Record<string, unknown>[]; errors: string[]; categoryProblems: CategoryProblem[]; excelRows: number[]};

function imageUrlProblem(value: unknown, lang: ImportLang) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  try {
    const url = new URL(text);
    if (url.protocol === 'http:' || url.protocol === 'https:') return '';
  } catch {
    /* rejected below */
  }
  return phrase(lang, 'رابط الصورة غير صالح', 'invalid image URL');
}

export function applyCategoryMappings(rows: Record<string, unknown>[], mappings: Record<string, number>, categoryIds: number[]) {
  return rows.map(row => {
    const current = Number(row.Category_ID);
    if (Number.isInteger(current) && categoryIds.includes(current)) return row;
    const key = String(row.Category_ID ?? '').trim();
    const mapped = mappings[key];
    if (!Number.isInteger(mapped) || mapped < 1 || !categoryIds.includes(mapped)) return row;
    return {...row, Category_ID: mapped};
  });
}

export function parseImportAvailable(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'boolean') return value;
  const s = String(value).trim().toLowerCase();
  if (s === '0' || s === 'false' || s === 'لا' || s === 'غير متاح' || s === 'no') return false;
  return true;
}

export function inspectProductImport(matrix: unknown[][], existingCodes: Iterable<string>, categoryIds: number[], lang: ImportLang = 'ar'): ImportInspection {
  const header = ((matrix[0] || []) as unknown[]);
  const errors: string[] = [];
  const indexByField = new Map<string, number>();
  header.forEach((cell, index) => {
    const field = canonicalHeader(cell);
    if (!field) return;
    if (indexByField.has(field)) {
      errors.push(phrase(lang, `عمود مكرر: ${fieldLabel(lang, field)}`, `Duplicate column: ${field}`));
      return;
    }
    indexByField.set(field, index);
  });
  const optional = new Set(['Code', 'Factory_Code', 'Factory_Name', 'Factory_Phone', 'Factory_Address', 'Original_Currency', 'Original_Price', 'Base_Price_ILS', 'Product_Image', 'Additional_Image_1', 'Additional_Image_2', 'Additional_Image_3', 'Available']);
  for (const field of PRODUCT_TEMPLATE_FIELDS) {
    if (optional.has(field.key)) continue;
    if (!indexByField.has(field.key)) {
      errors.push(phrase(lang, `عمود مفقود: ${field.ar}`, `Missing column: ${field.key}`));
    }
  }
  if (!indexByField.has('Base_Price_ILS') && !(indexByField.has('Original_Currency') && indexByField.has('Original_Price'))) {
    errors.push(phrase(lang, 'أضف السعر الأصلي أو السعر الأساسي بالشيكل', 'Add Original_Price or Base_Price_ILS'));
  }
  const indexed = matrix.slice(1).map((row, offset) => ({cells: (row || []) as unknown[], excelRow: offset + 2}));
  const body = indexed.filter(item => item.cells.some(cell => String(cell ?? '').trim() !== ''));
  if (!body.length) errors.push(phrase(lang, 'الملف فارغ', 'The file is empty'));
  if (body.length > 1000) errors.push(phrase(lang, 'الحد الأقصى 1000 صف', 'Maximum 1000 rows'));
  const rows = body.map(item => {
    const record: Record<string, unknown> = {};
    for (const [field, index] of indexByField) record[field] = item.cells[index];
    return record;
  });
  const excelRows = body.map(item => item.excelRow);
  const reviewed = reviewImportRows(rows, excelRows, existingCodes, categoryIds, lang);
  return {rows, errors: [...errors, ...reviewed.errors], categoryProblems: reviewed.categoryProblems, excelRows};
}

export function reviewImportRows(rows: Record<string, unknown>[], excelRows: number[], existingCodes: Iterable<string>, categoryIds: number[], lang: ImportLang = 'ar') {
  const errors: string[] = [];
  const codes = new Set(existingCodes);
  const categoryGroups = new Map<string, number[]>();
  rows.forEach((row, index) => {
    const problems: string[] = [];
    if (!row.Name_AR || !row.Name_EN || !row.Unit_AR || !row.Unit_EN) problems.push(phrase(lang, 'حقول مطلوبة', 'required fields'));
    const codeStr = String(row.Code || '').trim();
    if (codeStr) {
      if (codes.has(codeStr)) problems.push(phrase(lang, 'كود مكرر', 'duplicate code'));
      codes.add(codeStr);
    }
    const categoryId = Number(row.Category_ID);
    if (!Number.isInteger(categoryId) || !categoryIds.includes(categoryId)) {
      const shown = String(row.Category_ID ?? '').trim();
      problems.push(phrase(lang, `معرّف التصنيف غير موجود: ${shown || '—'}`, `Category_ID ${shown || '(empty)'} does not exist`));
      const key = shown;
      categoryGroups.set(key, [...(categoryGroups.get(key) || []), excelRows[index]]);
    }
    for (const imgKey of ['Product_Image', 'Additional_Image_1', 'Additional_Image_2', 'Additional_Image_3'] as const) {
      const imageProblem = imageUrlProblem(row[imgKey], lang);
      if (imageProblem) problems.push(`${fieldLabel(lang, imgKey)}: ${imageProblem}`);
    }
    if (!Number.isInteger(Number(row.Min_Qty)) || Number(row.Min_Qty) < 1) problems.push(phrase(lang, 'الحد الأدنى غير صالح', 'invalid minimum'));
    const legacy = row.Base_Price_ILS;
    const originalCurrency = String(row.Original_Currency ?? '').trim().toUpperCase();
    const originalPrice = row.Original_Price;
    const hasLegacy = legacy !== undefined && legacy !== '';
    const hasOriginal = originalCurrency !== '' || (originalPrice !== undefined && originalPrice !== '');
    if (!hasLegacy && !hasOriginal) problems.push(phrase(lang, 'سعر غير صالح', 'invalid price'));
    if (hasLegacy && (!Number.isFinite(Number(legacy)) || Number(legacy) < 0)) problems.push(phrase(lang, 'سعر غير صالح', 'invalid price'));
    if (hasOriginal) {
      const amount = Number(originalPrice);
      if (!['CNY', 'USD', 'ILS'].includes(originalCurrency) || !Number.isFinite(amount) || amount < 0) problems.push(phrase(lang, 'السعر الأصلي أو عملته غير صالحة', 'invalid original price'));
      else if (hasLegacy && originalCurrency !== 'ILS') problems.push(phrase(lang, 'لا تجمع السعر الأصلي بعملة غير الشيكل مع السعر الأساسي بالشيكل', 'ambiguous price columns'));
      else if (hasLegacy && originalCurrency === 'ILS' && Number(legacy) !== amount) problems.push(phrase(lang, 'السعر الأصلي لا يطابق السعر الأساسي بالشيكل', 'ambiguous price columns'));
    }
    row.Available = parseImportAvailable(row.Available) ? 1 : 0;
    if (problems.length) errors.push(`${phrase(lang, `صف ${excelRows[index]}`, `Row ${excelRows[index]}`)}: ${problems.join(' · ')}`);
  });
  const categoryProblems = [...categoryGroups].map(([value, problemRows]) => ({value, rows: problemRows}));
  return {errors, categoryProblems};
}
