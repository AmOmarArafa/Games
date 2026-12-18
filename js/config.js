// ===== إعدادات اللعبة الأساسية =====

export const WORLD = {
  GROUND: 830,          // مستوى الشارع
  // الجزء اللي الكاميرا لازم تعرضه دايمًا
  VIEW: { x: 0, y: 110, w: 1600, h: 760 },
};

// أبعاد العمارات والبلكونات (العمارة الشمال، اليمين بتتعكس)
export const BUILD = {
  GROUND_FLOOR: 125,    // ارتفاع الدور الأرضي (محلات)
  FH: 140,              // ارتفاع الدور
  SLAB: 18,             // سُمك السقف/الأرضية
  FLOORS: 4,            // عدد الأدوار اللي فيها بلكونات
  RAIL: 40,             // ارتفاع سور البلكونة
  WALL: 360,            // الحيطة اللي ورا البلكونة (العمارة الشمال)
  EDGE: 500,            // حافة البلكونة على الشارع (العمارة الشمال)
  MIRROR: 1600,         // x اليمين = MIRROR - x الشمال
};

export function slabTop(floor) {
  return WORLD.GROUND - BUILD.GROUND_FLOOR - (floor - 1) * BUILD.FH;
}
export const ROOF_Y = slabTop(BUILD.FLOORS) - BUILD.FH; // 145

export const PHYS = {
  GRAVITY: 1000,
  MIN_SPEED: 300,
  MAX_SPEED: 1300,
  SUBSTEPS: 4,
};

export const MAX_HP = 100;

// ===== الأسلحة =====
// ammo: أقصى عدد (كل شخصية بتاخد عدد عشوائي من 0 للرقم ده) | burst: بتتفرتك أول ما تخبط
// shatter: بتتكسر لو الخبطة قوية | icon: حجم الأيقونة
export const WEAPONS = {
  slipper: {
    name: 'شبشب', r: 13, dmg: 15, rest: 0.55, fric: 0.85, speed: 1.0, spin: 18,
    ammo: Infinity, word: 'طاخ!', wordColor: '#1e88e5', icon: 2.4,
  },
  egg: {
    name: 'بيضة', r: 11, dmg: 20, rest: 0.3, fric: 0.8, speed: 1.0, spin: 8,
    ammo: 3, word: 'طرش!', wordColor: '#f4a300', burst: 'egg', icon: 2.8,
  },
  waterBag: {
    name: 'كيس مية', r: 12, dmg: 18, rest: 0.2, fric: 0.7, speed: 1.0, spin: 4,
    ammo: 3, word: 'شلبط!', wordColor: '#0096c7', burst: 'water', splash: { r: 75, dmg: 10 }, icon: 2.6,
  },
  cup: {
    name: 'كوباية شاي', r: 9, dmg: 14, rest: 0.3, fric: 0.8, speed: 1.05, spin: 10,
    ammo: 3, word: 'تشششش!', wordColor: '#a8541c', shatter: { min: 140, colors: ['#d8eef5', '#b5651d', '#ffffff'] }, icon: 3,
  },
  ladle: {
    name: 'مغرفة', r: 11, dmg: 12, rest: 0.5, fric: 0.85, speed: 1.05, spin: 16,
    ammo: 3, word: 'تِك!', wordColor: '#607d8b', icon: 1.9,
  },
  brush: {
    name: 'فرشة', r: 11, dmg: 12, rest: 0.5, fric: 0.85, speed: 1.0, spin: 14,
    ammo: 3, word: 'بوك!', wordColor: '#8d5524', icon: 2.1,
  },
  pan: {
    name: 'طاسة', r: 14, dmg: 30, rest: 0.45, fric: 0.85, speed: 0.92, spin: 12,
    ammo: 2, word: 'طننننن!', wordColor: '#455a64', clang: true, icon: 1.7,
  },
  vase: {
    name: 'فازة', r: 13, dmg: 25, rest: 0.3, fric: 0.8, speed: 0.95, spin: 6,
    ammo: 2, word: 'كراش!', wordColor: '#2f6fb0', shatter: { min: 180, colors: ['#2f6fb0', '#f3efe6', '#e63946'], flowers: true }, icon: 2,
  },
  bucket: {
    name: 'جردل مية', r: 17, dmg: 25, splash: { r: 90, dmg: 12 }, rest: 0.35, fric: 0.8,
    speed: 0.9, spin: 7, ammo: 2, word: 'شششش!', wordColor: '#0096c7', icon: 2.2,
  },
  broom: {
    name: 'مقشة', r: 16, dmg: 22, rest: 0.4, fric: 0.8, speed: 0.9, spin: 7,
    ammo: 2, word: 'هوووب!', wordColor: '#b8860b', icon: 1.15,
  },
  watermelon: {
    name: 'بطيخة', r: 20, dmg: 35, rest: 0.3, fric: 0.75, speed: 0.85, spin: 5,
    ammo: 2, word: 'بووف!', wordColor: '#d62828', icon: 1.9,
  },
  toilet: {
    name: 'تواليت', r: 20, dmg: 45, rest: 0.25, fric: 0.75, speed: 0.78, spin: 4,
    ammo: 1, word: 'طرااااخ!', wordColor: '#5c6b73', shatter: { min: 260, colors: ['#ffffff', '#dfe6ea', '#b0bec5'] }, icon: 1.55,
  },
  tnt: {
    name: 'TNT', r: 15, dmg: 50, blast: 120, fuse: 0.9, rest: 0.45, fric: 0.8,
    speed: 0.95, spin: 9, ammo: 1, word: 'بووووم!', wordColor: '#ff6d00', icon: 2.4,
  },
};
export const WEAPON_ORDER = [
  'slipper', 'egg', 'waterBag', 'cup', 'ladle', 'brush', 'pan', 'vase', 'bucket', 'broom', 'watermelon', 'toilet', 'tnt',
];

// ===== الجيران اللي بيتفرجوا من الشبابيك =====
export const NEIGHBORS = [
  {
    id: 'teta', body: 'f', build: 1.1, outfit: 'dress', outfitColor: '#4a3f5c',
    skin: '#d9a07a', eyes: '#3a2414', hair: { style: 'hijab', color: '#d9d4c7' }, shoes: '#333',
    extras: { glasses: true },
  },
  {
    id: 'amm', body: 'm', build: 1.3, outfitColor: '#f5f5f5',
    skin: '#c68a5e', eyes: '#3a2414', hair: { style: 'bald', color: '#9e9e9e' }, pants: '#333', shoes: '#333',
    extras: { mustache: true },
  },
  {
    id: 'kid', body: 'm', build: 0.9, headScale: 1.3, outfitColor: '#2a9d8f',
    skin: '#e0a878', eyes: '#3a2414', hair: { style: 'short', color: '#1a1a1a' }, pants: '#333', shoes: '#333',
    extras: { grin: true },
  },
  {
    id: 'khala', body: 'f', build: 1.05, outfit: 'dress', outfitColor: '#2b6cb0',
    skin: '#e8b48a', eyes: '#3a2414', hair: { style: 'hijab', color: '#b23a48' }, shoes: '#333',
    extras: { lashes: true, blush: true, softSmile: true, lips: '#b5544f' },
  },
  {
    id: 'shab', body: 'm', build: 1, outfitColor: '#e76f51',
    skin: '#d19a6e', eyes: '#3a2414', hair: { style: 'curly', color: '#1b1b1b' }, pants: '#333', shoes: '#333',
    extras: {},
  },
];

// أول اختيار = كل شخصية بلبسها الأصلي زي الصورة
export const TEAM_COLORS = [
  { id: 'orig', name: 'الأصلي', hex: null },
  { id: 'red', name: 'الأحمر', hex: '#e63946' },
  { id: 'blue', name: 'الأزرق', hex: '#1d7fd1' },
  { id: 'green', name: 'الأخضر', hex: '#2a9d6f' },
  { id: 'orange', name: 'البرتقالي', hex: '#f8891e' },
  { id: 'purple', name: 'البنفسجي', hex: '#7b3fc4' },
  { id: 'yellow', name: 'الأصفر', hex: '#f2c230' },
  { id: 'pink', name: 'البمبي', hex: '#ff6fa5' },
  { id: 'black', name: 'الأسود', hex: '#2e3142' },
  { id: 'white', name: 'الأبيض', hex: '#f1f1f1' },
];

// لون الفريق في الواجهة لما يكون لابس لبسه الأصلي
export const SIDE_ACCENT = ['#d4432c', '#16707a'];

// ===== الشخصيات (تصميمات مؤقتة لحد ما نرفع الصور الحقيقية) =====
export const CHARACTERS = [
  {
    // مبني على صورة Omar: جاكيت منفوخ بياقة عالية، جينز غامق، كوتشي أبيض، نضارة فوق الراس، ضحكة كبيرة
    outfitColor: '#f1f1f1', id: 'omar', name: 'Omar', body: 'm', build: 1, outfit: 'puffer', idle: 'pockets',
    skin: '#e6b48e', eyes: '#4a2c17', hair: { style: 'fade', color: '#2a1d16' },
    inner: '#1c1c1c', pants: '#3b3f47', shoes: '#f4f4f4',
    extras: { sneakers: true, sunglassesTop: '#4a4a4a', grin: true, highCollar: true, watch: true },
  },
  {
    // مبني على صورة Aly: أصلع، دقن قصيرة كاملة، حواجب تقيلة، بدلة وقميص أبيض وكرافتة لبني
    outfitColor: '#24345a', id: 'aly', name: 'Aly', body: 'm', build: 1.05, outfit: 'suit',
    skin: '#e8b28a', eyes: '#3a2414', hair: { style: 'shaved', color: '#2a1c14' },
    pants: '#232a3d', shoes: '#1a1a1a',
    extras: { beard: '#2a1c14', boldBrows: true, blush: true, softSmile: true, lips: '#b5655a', tie: '#5aa9e6' },
  },
  {
    // مبني على صورة Youssef: شعر قصير وجوانب خفيفة، تيشيرت واسع، شورت إسود، شبشب إسود، ماسك موبايل
    outfitColor: '#f3f1ec', id: 'youssef', name: 'Youssef', body: 'm', build: 1.1, idle: 'phone',
    skin: '#e9b58f', eyes: '#3a2414', hair: { style: 'crop', color: '#1c1410' },
    pants: '#1d1d22', shorts: true, shoes: '#2a2a2e',
    extras: { slides: true, blush: true, print: 'text', shortsMark: '#2f5fd0' },
  },
  {
    // مبني على صورة Mohamed (حمو): شعر كيرلي فوق وجوانب خفيفة، دقن خفيفة، تيشيرت، جينز مقطّع، سلسلة وساعة
    outfitColor: '#1f1f23', id: 'hamo', name: 'Hamo', body: 'm', build: 1,
    skin: '#d6a074', eyes: '#3a2414', hair: { style: 'curlyFade', color: '#1d1410' },
    pants: '#26262b', shoes: '#1d1d1d',
    extras: {
      beard: '#1d1410', beardThin: true, boldBrows: true, blush: true, softSmile: true, lips: '#a85d4f',
      print: 'text', ripped: true, chain: true, watch: '#c0392b',
    },
  },
  {
    // مبني على صورة Sarah: شعر بني مموّج لحد الكتف، تيشيرت بطبعة فيونكة، خدود وردي، ابتسامة هادية
    outfitColor: '#8e44ad', id: 'sarah', name: 'Sarah', body: 'f', build: 1, outfit: 'tshirt', idle: 'folded', headTilt: 0.1,
    skin: '#efc29f', eyes: '#3d2416', hair: { style: 'wavyBob', color: '#3b2418' },
    pants: '#5b7fa6', shoes: '#efefef',
    extras: { blush: true, lashes: true, softSmile: true, lips: '#c0605f', print: 'bow' },
  },
  {
    // مبني على صورة Dina: طرحة سودا، نضارة فوق الراس، جاكيت منفوخ، بلوزة نبيتي، جينز فاتح، شنطة، بوز وعلامة سلام
    outfitColor: '#26262c', id: 'dina', name: 'Dina', body: 'f', build: 1.12, outfit: 'puffer', idle: 'peace',
    skin: '#e8b592', eyes: '#3d2416', hair: { style: 'hijab', color: '#1c1a1f' },
    inner: '#7a1f2e', pants: '#8fb6db', shoes: '#e9dcc3',
    extras: {
      sunglassesTop: '#c9a64a', pout: true, lips: '#9b2f42', pearl: true, necklace: true,
      bag: true, cuffs: true, lashes: true, boldBrows: true,
    },
  },
  {
    // مبني على صورة Alaa: شعر إسود ناعم مفروق من النص، سكارف كريمي، بلوفر تريكو، ابتسامة هادية
    outfitColor: '#3a3a40', id: 'alaa', name: 'Alaa', body: 'f', build: 1, outfit: 'sweater', idle: 'shy', headTilt: 0.12,
    skin: '#f1c8a4', eyes: '#3d2416', hair: { style: 'longStraight', color: '#16131a' },
    skirt: '#3b3a44', shoes: '#2b2b2b',
    extras: { scarf: '#e8dfcf', blush: true, lashes: true, softSmile: true, lips: '#c0605f' },
  },
  {
    // مبني على صورة Judy: ديل حصان واطي، نضارة شفافة كبيرة، ضحكة بالسنان، جاكيت منفوخ مفتوح وسويتشيرت رمادي
    outfitColor: '#26262c', id: 'judy', name: 'Judy', body: 'f', build: 0.98, outfit: 'puffer', idle: 'folded', headTilt: 0.1,
    skin: '#f0c6a2', eyes: '#3d2416', hair: { style: 'lowPonytail', color: '#2a1d18' },
    inner: '#9b9b9b', pants: '#3a3f4b', shoes: '#ececec',
    extras: { clearGlasses: '#e9c3b6', grin: true, blush: true, lashes: true, openJacket: true, hood: true, sneakers: true },
  },
];

export const CHAR_BY_ID = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));
