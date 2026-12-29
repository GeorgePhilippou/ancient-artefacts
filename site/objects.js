// Every artefact on the site, in one list. The timeline, the summaries and the fact lists are all drawn from it: add an entry here and it appears.
// Years: negative is BC, positive is AD. made: [earliest, latest] year it could have been made. then: where it was from that year on, [year, words], in order. born: said of the year it was made, when that is known. trail: where and when it was made and found, and where it is now.
export const OBJECTS = [
  { key: 'ur', name: 'Standard of Ur', at: 'ur', img: 'hall-ur.webp', made: [-2550, -2400], found: 1928,
    then: [[-2400, 'Buried in a royal tomb at Ur, in what is now Iraq'], [1928, 'In the British Museum, London']],
    trail: [['Sumer, now southern Iraq', 'about 2550 to 2400 BC'], ['Ur, Iraq', '1927 to 1928'], ['British Museum, London', '']],
    facts: [['Made', 'Sumer, now southern Iraq, about 2550 to 2400 BC'], ['Found', '1927 to 1928, by Leonard Woolley’s team, in a royal tomb at Ur'], ['Now in', 'British Museum, London']],
    why: 'It is one of the earliest pictures of an army at war. It also shows a feast, and so how people in one of the first cities dressed, travelled, ate and made music, about 4,500 years ago.',
    unique: 'It tells a long story in order, row by row, using pictures alone. Few things this old show so many kinds of people at once, from the king to his prisoners.' },
  { key: 'phaistos', name: 'Phaistos Disc', at: 'phaistos', img: 'hall-phaistos.webp', made: [-1850, -1300], found: 1908,
    then: [[-1300, 'Buried beside the palace of Phaistos, on Crete'], [1908, 'In the museum at Heraklion, Crete']],
    trail: [['Crete', 'about 1850 to 1300 BC'], ['Palace of Phaistos, Crete', '1908'], ['Archaeological Museum, Heraklion', '']],
    facts: [['Made', 'Crete, between about 1850 and 1300 BC'], ['Found', '3 July 1908, by Luigi Pernier, in the palace of Phaistos'], ['Now in', 'Heraklion Archaeological Museum']],
    why: 'It is one of the oldest texts made by stamping ready-made signs, an idea close to printing, some 3,000 years before Gutenberg. It is also one of the great unread texts.',
    unique: 'It is the only text of any length in its script. Linear A, an unread script from the same island, survives on some 1,400 objects. This one survives on a single disc.' },
  { key: 'rosetta', name: 'Rosetta Stone', at: 'rosetta', img: 'hall-rosetta.webp', made: [-196, -196], found: 1799,
    then: [[-196, 'Standing in a temple in Egypt'], [394, 'Somewhere in Egypt. Hieroglyphs are falling out of use'], [1470, 'Built into the wall of a fort at Rashid (Rosetta), Egypt'], [1799, 'Dug out of the fort at Rashid, Egypt, by French soldiers'], [1802, 'In the British Museum, London']], born: 'Carved this year in Egypt, to stand in a temple',
    trail: [['Egypt', '27 March 196 BC'], ['Rashid (Rosetta), Egypt', '1799'], ['British Museum, London', '']],
    facts: [['Made', 'Egypt, 27 March 196 BC'], ['Found', 'July 1799, by French soldiers at Rashid, which Europeans called Rosetta'], ['Now in', 'British Museum, London']],
    why: 'It gave back a lost language. Because scholars could read its Greek, they could work out its hieroglyphs, and with them some 3,000 years of Egyptian writing.',
    unique: 'Other copies of this decree exist, and so do other texts in two or three scripts. This was the first found with enough of all three to work from.' },
  { key: 'mech', name: 'Antikythera mechanism', at: 'then', img: 'hall-mech.webp', made: [-205, -60], found: 1901,
    then: [[-60, 'On the sea bed off the Greek island of Antikythera, in a wrecked ship'], [1901, 'In the National Archaeological Museum, Athens']],
    trail: [['The Greek world, workshop unknown', 'about 205 to 60 BC'], ['Shipwreck off Antikythera, Greece', '1901'], ['National Archaeological Museum, Athens', '']],
    facts: [['Made', 'The Greek world, between about 205 and 60 BC'], ['Found', '1901, by sponge divers, in a shipwreck off Antikythera'], ['Now in', 'National Archaeological Museum, Athens']],
    why: 'It proves that Greek makers could build a working model of the sky in bronze gears, about 2,000 years ago. When it was found, most scholars could not believe it was that old.',
    unique: 'No other machine like it survives from the ancient world. Nothing as complex is known again until the great clocks of the 1300s.' },
  { key: 'lewis', name: 'Lewis Chessmen', at: 'lewis', img: 'hall-lewis.webp', made: [1150, 1200], found: 1831,
    then: [[1200, 'Hidden or lost on the Isle of Lewis, Scotland, though no one knows in which year'], [1831, 'In museums, most of them in London']],
    trail: [['Probably Trondheim, Norway', 'about 1150 to 1200'], ['Isle of Lewis, Scotland', '1831'], ['British Museum, London, and Edinburgh', '']],
    facts: [['Made', 'Probably Trondheim, Norway, about 1150 to 1200'], ['Found', '1831, near Uig on the Isle of Lewis, Scotland'], ['Now in', 'British Museum, London (82), and National Museum of Scotland, Edinburgh (11)']],
    why: 'They show chess at a turning point. The army of the Indian game has become a European court, with queens and bishops. The Norse world is still there too, in soldiers who bite their shields.',
    unique: 'Few medieval chess sets survive at all. Here there are 78 pieces from at least four of them, with some of the earliest bishops known on any chessboard.' },
];
// Well-known dates, to compare with. Shown under the timeline.
export const EVENTS = [[-2560, 'Great Pyramid built'], [-1323, 'Tutankhamun dies'], [-776, 'First recorded Olympic Games'], [-438, 'Parthenon completed'], [-323, 'Alexander the Great dies'], [-44, 'Julius Caesar killed'], [394, 'Last known hieroglyphs carved'], [476, 'Western Roman Empire falls'], [1066, 'Battle of Hastings'], [1455, 'Gutenberg prints the Bible'], [1969, 'First people on the Moon']];

export const summary = key => { const o = OBJECTS.find(o => o.key === key); return `<h2>In short</h2><p><b>Why it matters.</b> ${o.why}</p><p><b>What makes it unique.</b> ${o.unique}</p><dl>${o.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`; };
