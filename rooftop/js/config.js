// إعدادات لعبة الخناق: الشخصيات، الأسلحة، الفيزياء، والضربات
// الوحدات: متر تقريبًا، والوقت بالثواني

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

// ألوان اللاعبين (علامة فوق الراس وكارت الـ HUD)
export const PLAYER_COLORS = ['#e53935', '#1e88e5', '#43a047', '#f9a825'];

export const PHYS = {
  GRAV: 40, MAX_FALL: 17, FAST_FALL: 25,
  RUN: 7.6, GROUND_ACC: 70, GROUND_FRIC: 60,
  AIR_MAX: 6.8, AIR_ACC: 34,
  JUMP_V: 13.2, AIR_JUMP_V: 12, AIR_JUMPS: 2,
  DODGE_TIME: 0.32, DODGE_SPEED: 10, DODGE_CD: 0.9,
  RADIUS: 0.34, HEIGHT: 1.85,
  KB_DECAY: 0.986,          // الطيران بعد الضربة بيهدى تدريجي
  STOCKS: 3, RESPAWN: 1.6, SPAWN_INVULN: 2,
};

// حدود الطيران: اللي يعدّيها بيخسر روح
export const BLAST = { left: -19, right: 19, bottom: -10, top: 16 };

// الضربات: t = وقت (تحضير، ضربة، رجوع) - off = مكان الضربة قدام الشخصية - r = نصف القطر
// dmg ضرر، base و grow للطيران (بيكبر مع ضرر اللي اتضرب)، ang زاوية الطيران بالدرجات
export const MOVES = {
  jab:      { t: [0.07, 0.08, 0.14], off: [0.72, 0.95], r: 0.46, dmg: 6,  base: 4.2, grow: 0.07, ang: 32 },
  upper:    { t: [0.08, 0.10, 0.16], off: [0.30, 1.75], r: 0.56, dmg: 7,  base: 4.6, grow: 0.07, ang: 82 },
  sweep:    { t: [0.07, 0.09, 0.15], off: [0.65, 0.25], r: 0.5,  dmg: 6,  base: 4.0, grow: 0.07, ang: 22 },
  stomp:    { t: [0.10, 0.12, 0.18], off: [0.10, -0.05], r: 0.58, dmg: 8, base: 4.4, grow: 0.08, ang: -70 },
  heavy:    { t: [0.26, 0.10, 0.28], off: [0.95, 0.95], r: 0.66, dmg: 14, base: 6.5, grow: 0.14, ang: 38 },
  heavyUp:  { t: [0.24, 0.12, 0.28], off: [0.20, 1.95], r: 0.72, dmg: 13, base: 6.5, grow: 0.155, ang: 86 },
  heavyDown:{ t: [0.24, 0.12, 0.30], off: [0.00, 0.30], r: 1.05, dmg: 12, base: 6.0, grow: 0.125, ang: 30, both: true },
  meteor:   { t: [0.20, 0.12, 0.26], off: [0.20, -0.10], r: 0.66, dmg: 13, base: 5.5, grow: 0.12, ang: -80 },
};

// أسلحة مصرية بتنزل من السما
// reach يكبّر مسافة الضربة، dmg و kb مضاعفات، speed أسرع/أبطأ
export const WEAPONS = {
  slipper: { name: 'شبشب', reach: 1.1,  dmg: 1.15, kb: 1.0,  speed: 1.25, color: '#1e88e5' },
  ladle:   { name: 'مغرفة', reach: 1.35, dmg: 1.3,  kb: 1.1,  speed: 1.0,  color: '#b0bec5' },
  broom:   { name: 'مقشة', reach: 1.75, dmg: 1.2,  kb: 1.05, speed: 0.92, color: '#c8a24a' },
  pan:     { name: 'طاسة', reach: 1.3,  dmg: 1.55, kb: 1.35, speed: 0.82, color: '#37474f' },
  stick:   { name: 'شومة', reach: 1.55, dmg: 1.4,  kb: 1.2,  speed: 0.9,  color: '#8d5a2b' },
};
export const WEAPON_IDS = Object.keys(WEAPONS);
// السلاح لما يترمي
export const THROWN = { speed: 17, dmg: 11, base: 5, grow: 0.09, life: 1.6 };

// السطوح: المنصة الكبيرة صلبة، والصغيرة بتعدّي منها من تحت
export const PLATFORMS = [
  { x1: -8.2, x2: 8.2, y: 0, solid: true, name: 'السطوح' },
  { x1: -6.9, x2: -3.5, y: 3.5, name: 'برج الحمام' },
  { x1: 3.5, x2: 6.9, y: 3.5, name: 'التانك' },
  { x1: -1.7, x2: 1.7, y: 6.6, name: 'حبل الغسيل' },
];
export const SPAWNS = [[-4.5, 0], [4.5, 0], [-1.6, 0], [1.6, 0]];
