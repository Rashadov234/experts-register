/**
 * English labels for the Arabic values stored in the register data.
 * The data keeps everything exactly as the Official Gazette printed it (in Arabic);
 * these maps are only used for display.
 */

/** Governorate (Arabic) -> English name. An empty string means "not stated" in the source. */
export const GOVERNORATE_NAMES = {
  بيروت: 'Beirut',
  'جبل لبنان': 'Mount Lebanon',
  'لبنان الشمالي': 'North Lebanon',
  'لبنان الجنوبي': 'South Lebanon',
  البقاع: 'Beqaa',
  النبطية: 'Nabatieh',
  عكار: 'Akkar',
  'بعلبك الهرمل': 'Baalbek-Hermel',
  '': 'Not stated',
};

/**
 * Fixed display order for governorates (largest first).
 * The position in this array is also the colour slot: governorate i uses CSS variable --g{i}.
 */
export const GOVERNORATE_ORDER = ['جبل لبنان', 'بيروت', 'لبنان الشمالي', 'لبنان الجنوبي', 'البقاع', 'النبطية', ''];

/** Branch of expertise (Arabic) -> English. Less common branches are shown in Arabic only. */
export const BRANCH_NAMES = {
  المحاسبة: 'Accounting',
  'السير والميكانيك': 'Traffic & vehicle mechanics',
  التخمين: 'Valuation',
  الترجمة: 'Translation',
  'الهندسة المدنية': 'Civil engineering',
  'الهندسة المعمارية': 'Architecture',
  'وكلاء التفليسة': 'Bankruptcy trustees',
  المساحة: 'Surveying',
  'الأدلة الجنائية': 'Forensic evidence',
  'الشؤون البحرية': 'Maritime affairs',
  'تدقيق الخطوط': 'Handwriting examination',
  'الهندسة الكهربائية': 'Electrical engineering',
  'الهندسة المعلوماتية': 'Computer engineering',
  'الهندسة الزراعية': 'Agricultural engineering',
  'الطب العام': 'General medicine',
  'هندسة الميكانيك': 'Mechanical engineering',
  'حرائق وإطفاء': 'Fires & firefighting',
  الصيدلة: 'Pharmacy',
  المقاولات: 'Contracting',
  'وكلاء التفليسة ومراقبي الصلح الاحتياطي': 'Bankruptcy trustees & settlement supervisors',
  'الهندسة الداخلية والديكور': 'Interior design & decoration',
  'الشؤون المالية': 'Financial affairs',
  'الشؤون المصرفية': 'Banking affairs',
  'طب الاسنان': 'Dentistry',
  الالكترونيك: 'Electronics',
  'الصناعة والمهن': 'Industry & trades',
  البيئة: 'Environment',
  'التدفئة والتبريد': 'Heating & cooling',
  'الكترو ميكانيك': 'Electro-mechanics',
  الآثار: 'Antiquities',
  'الشؤون الزراعية': 'Agricultural affairs',
  'الشؤون المالية والمصرفية': 'Financial & banking affairs',
  الهندسة: 'Engineering',
  'الهندسة الميكانيكية': 'Mechanical engineering',
  الاطباء: 'Physicians',
  'الطب والصيدلة': 'Medicine & pharmacy',
  'الصياغة والاحجار الكريمة': 'Jewellery & gemstones',
  الكيمياء: 'Chemistry',
  'المصاعد الكهربائية': 'Electric lifts',
  الإدارة: 'Administration',
};

/** Decision type (Arabic) -> English. */
export const DECISION_TYPE_NAMES = {
  قرار: 'Decision',
  مرسوم: 'Decree',
  'امر اداري': 'Administrative order',
  'تصحيح خطا': 'Correction',
  تعميم: 'Circular',
  قانون: 'Law',
  'مرسوم اشتراعي': 'Decree-law',
  'علم وخبر': 'Notice',
  بيان: 'Statement',
  تقرير: 'Report',
  محضر: 'Minutes',
  'قرار نافذ حكماً': 'Decision in force by law',
};

/** Kinds of change made to the register after publication, keyed by the Arabic value in the data. */
export const EVENT_KINDS = {
  شطب: {
    label: 'Struck off',
    badgeClass: 'b-strike',
    color: 'var(--red-ink)',
    softColor: 'var(--red-soft)',
    description: 'Removed from the tables, at the expert’s request or otherwise',
  },
  نقل: {
    label: 'Transferred',
    badgeClass: 'b-move',
    color: 'var(--accent)',
    softColor: 'var(--accent-soft)',
    description: 'Moved to another branch or governorate',
  },
  تصحيح: {
    label: 'Name corrected',
    badgeClass: 'b-fix',
    color: '#d18a0a',
    softColor: 'var(--amber-soft)',
    description: 'Printed wrongly, then corrected',
  },
  إلحاق: {
    label: 'Added',
    badgeClass: 'b-add',
    color: 'var(--green)',
    softColor: 'var(--green-soft)',
    description: 'Added after being left off a table',
  },
};

/** Display order of the event kinds. */
export const EVENT_KIND_ORDER = ['شطب', 'نقل', 'تصحيح', 'إلحاق'];

/** Person status bit flags, as stored in the data (people[i][3]). */
export const STATUS_STRUCK_OFF = 1;
export const STATUS_TRANSFERRED = 2;

/** The page of the Gazette shown in the hero: issue 49 of 2010, first page of the complete register. */
export const HERO_PAGE = { decisionId: '67186', page: 6654 };
