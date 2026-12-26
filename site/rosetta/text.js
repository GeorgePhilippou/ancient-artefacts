import { W, DEMOTIC, GREEK } from './shape.js';
// centre of a line of writing at pixel x of ink.jpg. Lines count from 1.
const along = (T, n, x) => { const [a, b, c] = T.x, [p, q, r] = T.y.map(l => l[n - 1]); return x < b ? p + (q - p) * (x - a) / (b - a) : q + (r - q) * (x - b) / (c - b); };
export const SCRIPTS = {
  hier: { name: 'Hieroglyphs', pitch: 29.6, rtl: true, at: (n, x) => 52 + 29.55 * (n - 1) + (1000 - x) * .0018 * (n - 1) },
  dem: { name: 'Demotic', pitch: 16, rtl: true, at: (n, x) => along(DEMOTIC, n, x) },
  greek: { name: 'Greek', pitch: 10.4, rtl: false, at: (n, x) => along(GREEK, n, x) },
};
// where each line starts and stops on the broken stone, near enough for a marker
export const EDGE = {
  hier: n => [[735, 955], [628, 965], [528, 1002], [478, 1022], [392, 1022], [330, 1035], [276, 1035], [240, 1046], [203, 1046], [160, 1048], [130, 1066], [92, 1070], [68, 1080], [62, 1090]][n - 1],
  dem: n => [60, Math.min(1222, 1112 + n * 6.5)],
  greek: n => [n > 51 ? 56 + (n - 51) * 6 : 48, n < 28 ? 1232 : 1232 - (n - 27) * 13.2],
};
// The same words in three scripts. say: scholars' spelling of the sounds; lit: word for word; box: exact words, in pixels along the line.
export const WORDS = [
  { id: 'name', en: 'The king’s name', hier: { lines: [6], box: [637, 745], say: 'Ptwlmys ꜥnḫ ḏ.t mr.y Ptḥ', lit: 'Ptolemy, living for eternity, beloved of Ptah' }, dem: { lines: [22], say: 'Pr-ꜥꜣ Ptlwmjꜣs ꜥnḫ ḏ.t', lit: 'Pharaoh Ptolemy, living for eternity' }, greek: { lines: [38], box: [500, 711], gr: 'ΤΟΥ ΑΙΩΝΟΒΙΟΥ ΒΑΣΙΛΕΩΣ ΠΤΟΜΑΙΟΥ', lit: 'of the ever-living king Ptolemy' },
    note: 'A name sounds the same in any language, so this is where decoding began. The hieroglyphs put it in a ring. In the Greek the carver slipped: ΠΤΟΜΑΙΟΥ should be ΠΤΟΛΕΜΑΙΟΥ.' },
  { id: 'egypt', en: 'Defender of Egypt', hier: { lines: [6], say: 'Ptwlmys nḏ Bꜣq.t', lit: 'Ptolemy, protector of the Bright Land' }, dem: { lines: [23], say: 'Ptlwmjꜣs nḏ Bqj … i.ir nḫṱ Kmj', lit: 'Ptolemy, protector of the Bright Land … who saves the Black Land' }, greek: { lines: [39], box: [180, 470], gr: 'ΠΤΟΛΕΜΑΙΟΥ ΤΟΥ ΕΠΑΜΥΝΑΝΤΟΣ ΤΗΙ ΑΙΓΥΠΤΩΙ', lit: 'of Ptolemy, who came to the aid of Egypt' },
    note: 'One country, three names. “Bright Land” was already an old-fashioned word, so both Egyptian versions stop to explain it. “Black Land”, from the dark soil by the Nile, was the everyday name. The Greek just says Egypt.' },
  { id: 'justice', en: 'Justice, like a god', hier: null, dem: { lines: [11], say: 'Ḏḥwtj pꜣ ꜥꜣ pꜣ ꜥꜣ', lit: 'Thoth the great, the great' }, greek: { lines: [19], box: [448, 671], gr: 'ΚΑΘΑΠΕΡ ΕΡΜΗΣ Ο ΜΕΓΑΣ ΚΑΙ ΜΕΓΑΣ', lit: 'just as Hermes the great and great' },
    note: 'The Greek changes the god but keeps the Egyptian phrase. Egyptian says “very great” by repeating the word, and the Greek copies that, which was not normal Greek.' },
  { id: 'crown', en: 'The double crown', hier: { lines: [9], say: 'sḫm.ty', lit: 'the Two Powerful Ones' }, dem: { lines: [26], lit: 'the double crown, in the middle of the others' }, greek: { lines: [44], box: [697, 812], gr: 'ΒΑΣΙΛΕΙΑ ΨΧΕΝΤ', lit: 'the crown Pschent' },
    note: 'It joins the crowns of Upper and Lower Egypt. Greek had no word for it, so it spells out the Egyptian one: Pschent is “sekhemty” with “the” in front.' },
  { id: 'birthday', en: 'The king’s birthday', hier: { lines: [10], say: 'hrw ms.wt nṯr nfr ꜥnḫ ḏ.t', lit: 'day of birth of the good god, living for eternity' }, dem: { lines: [27, 28], say: 'hrw-ms Pr-ꜥꜣ', lit: 'birthday of Pharaoh' }, greek: { lines: [46], box: [776, 922], gr: 'ΓΕΝΕΘΛΙΑ ΤΟΥ ΒΑΣΙΛΕΩΣ', lit: 'birthday feast of the king' },
    note: 'The same man is a god in the hieroglyphs, Pharaoh in the Demotic and a king in the Greek. Each version speaks to its own readers.' },
  { id: 'newyear', en: 'Five days from new year', hier: { lines: [12], say: 'tp.y ꜣḫ.t sw 1 nfry.t-r hrw 5', lit: 'first month of the flood season, day 1, up to day 5' }, dem: { lines: [29, 30], say: 'ibd-1 ꜣḫ.t sw 1 šꜥ hrw 5', lit: 'first month of the flood season, day 1, up to day 5' }, greek: { lines: [50], box: [85, 375], gr: 'ΑΠΟ ΤΗΣ ΝΟΥΜΗΝΙΑΣ ΤΟΥ ΘΩΥΘ ΕΦ ΗΜΕΡΑΣ ΠΕΝΤΕ', lit: 'from the first of Thoth, for five days' },
    note: 'The Egyptian counts months within seasons named after the Nile. The Greek uses the month’s name, Thoth, after the Egyptian god.' },
  { id: 'scripts', en: 'The three scripts', hier: { lines: [14], say: 'sẖꜣ n mdw-nṯr, sẖꜣ n šꜥ.t, sḫꜣ.w n Ḥꜣ.w-nb.w', lit: 'writing of the gods’ words, writing of documents, writing of the Aegeans' }, dem: { lines: [32], say: 'sẖ-md-nṯr sẖ-šꜥ.t sẖ-wjnn', lit: 'writing of the gods’ words, writing of documents, writing of the Ionians' }, greek: { lines: [54], box: [166, 522], gr: 'ΤΟΙΣ ΤΕ ΙΕΡΟΙΣ ΚΑΙ ΕΓΧΩΡΙΟΙΣ ΚΑΙ ΕΛΛΗΝΙΚΟΙΣ ΓΡΑΜΜΑΣΙΝ', lit: 'in sacred, native and Greek letters' },
    note: 'The stone describes itself. This line told scholars that all three texts say the same thing. Egyptians called Greeks after the sea or the coast they came from.' },
];
export { W };
