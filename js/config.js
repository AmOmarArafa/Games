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
export const WEAPONS = {
  slipper: {
    name: 'شبشب', r: 13, dmg: 15, rest: 0.55, fric: 0.85, speed: 1.0, spin: 18,
    ammo: Infinity, word: 'طاخ!', wordColor: '#1e88e5',
  },
  egg: {
    name: 'بيضة', r: 11, dmg: 20, rest: 0.3, fric: 0.8, speed: 1.0, spin: 8,
    ammo: 2, word: 'طرش!', wordColor: '#f4a300',
  },
  bucket: {
    name: 'جردل مية', r: 17, dmg: 25, splash: { r: 90, dmg: 12 }, rest: 0.35, fric: 0.8,
    speed: 0.9, spin: 7, ammo: 1, word: 'شششش!', wordColor: '#0096c7',
  },
  watermelon: {
    name: 'بطيخة', r: 20, dmg: 35, rest: 0.3, fric: 0.75, speed: 0.85, spin: 5,
    ammo: 1, word: 'بووف!', wordColor: '#d62828',
  },
  tnt: {
    name: 'TNT', r: 15, dmg: 50, blast: 120, fuse: 0.9, rest: 0.45, fric: 0.8,
    speed: 0.95, spin: 9, ammo: 1, word: 'بووووم!', wordColor: '#ff6d00',
  },
};
export const WEAPON_ORDER = ['slipper', 'egg', 'bucket', 'watermelon', 'tnt'];

// ===== ألوان الفرق =====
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
