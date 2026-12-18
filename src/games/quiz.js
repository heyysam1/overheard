// Quiz Duel question bank. Answers live only here on the server: the
// public payload carries the question and options, never the answer,
// until the reveal. Multiple choice accepts the option text or its
// letter; short answer accepts any listed variant, normalised.

import { normaliseAnswer } from './duel.js';

const mc = (cat, q, options, answerIndex) => ({ cat, q, options, answerIndex });
const sa = (cat, q, answer, accept = []) => ({ cat, q, answer, accept: [answer, ...accept] });

export const QUIZ_BANK = [
  // Science
  mc('science', 'Which planet has the largest ring system?', ['Saturn', 'Jupiter', 'Uranus', 'Neptune'], 0),
  mc('science', 'What is the chemical symbol for gold?', ['Gd', 'Go', 'Au', 'Ag'], 2),
  sa('science', 'How many legs does a spider have?', '8', ['eight']),
  mc('science', 'Which organelle produces most of a cell\'s energy?', ['Nucleus', 'Ribosome', 'Golgi body', 'Mitochondrion'], 3),
  sa('science', 'What gas do plants absorb from the air for photosynthesis?', 'carbon dioxide', ['co2']),
  mc('science', 'At what temperature Celsius does water boil at sea level?', ['90', '100', '110', '120'], 1),
  sa('science', 'What force keeps planets in orbit around the Sun?', 'gravity', ['gravitation']),
  mc('science', 'Which blood cells carry oxygen?', ['White cells', 'Platelets', 'Red cells', 'Plasma cells'], 2),
  sa('science', 'How many sides does a hexagon have?', '6', ['six']),
  mc('science', 'What is the speed of light in vacuum, roughly, in km per second?', ['30000', '150000', '300000', '1000000'], 2),
  sa('science', 'Which metal is liquid at room temperature?', 'mercury'),
  mc('science', 'DNA is shaped like a...', ['Single helix', 'Double helix', 'Triple helix', 'Flat sheet'], 1),
  // History
  mc('history', 'In which year did humans first land on the Moon?', ['1965', '1969', '1972', '1975'], 1),
  sa('history', 'Which ancient civilisation built the pyramids of Giza?', 'egyptians', ['egypt', 'ancient egypt', 'the egyptians']),
  mc('history', 'The Berlin Wall fell in which year?', ['1985', '1987', '1989', '1991'], 2),
  sa('history', 'Who was the first President of the United States?', 'george washington', ['washington']),
  mc('history', 'Which empire was founded by Genghis Khan?', ['Ottoman Empire', 'Mongol Empire', 'Roman Empire', 'Persian Empire'], 1),
  sa('history', 'In which year did World War II end?', '1945'),
  mc('history', 'The printing press with movable type in Europe is credited to...', ['Leonardo da Vinci', 'Isaac Newton', 'Johannes Gutenberg', 'Galileo Galilei'], 2),
  sa('history', 'Which ship famously sank on its maiden voyage in 1912?', 'titanic', ['rms titanic', 'the titanic']),
  mc('history', 'Which country was the first to grant women the vote, in 1893?', ['United States', 'New Zealand', 'United Kingdom', 'France'], 1),
  sa('history', 'Who painted the Mona Lisa?', 'leonardo da vinci', ['da vinci', 'leonardo']),
  // Geography
  mc('geography', 'What is the longest river in the world?', ['Amazon', 'Yangtze', 'Mississippi', 'Nile'], 3),
  sa('geography', 'What is the capital of Japan?', 'tokyo'),
  mc('geography', 'Which is the largest hot desert on Earth?', ['Gobi', 'Sahara', 'Kalahari', 'Mojave'], 1),
  sa('geography', 'Mount Everest sits on the border of Nepal and which other country?', 'china'),
  mc('geography', 'Which country has the largest population today?', ['China', 'United States', 'India', 'Indonesia'], 2),
  sa('geography', 'What is the smallest continent by land area?', 'australia', ['oceania']),
  mc('geography', 'The Strait of Gibraltar separates Spain from which country?', ['Algeria', 'Morocco', 'Tunisia', 'Portugal'], 1),
  sa('geography', 'Which ocean is the largest?', 'pacific', ['pacific ocean', 'the pacific']),
  mc('geography', 'Iceland\'s capital is...', ['Oslo', 'Helsinki', 'Reykjavik', 'Tallinn'], 2),
  sa('geography', 'How many continents are there in the common seven-continent model?', '7', ['seven']),
  // Tech
  mc('tech', 'What does "CPU" stand for?', ['Central Processing Unit', 'Computer Personal Unit', 'Central Program Utility', 'Core Processing Utility'], 0),
  sa('tech', 'How many bits are in one byte?', '8', ['eight']),
  mc('tech', 'Which company created the Java programming language?', ['Microsoft', 'Sun Microsystems', 'IBM', 'Oracle'], 1),
  sa('tech', 'What does "www" stand for in a web address?', 'world wide web'),
  mc('tech', 'In computing, what does "RAM" stand for?', ['Rapid Access Memory', 'Random Access Memory', 'Read And Modify', 'Remote Access Machine'], 1),
  sa('tech', 'Who co-founded Apple with Steve Jobs and Ronald Wayne?', 'steve wozniak', ['wozniak']),
  mc('tech', 'Which protocol secures web traffic with encryption?', ['FTP', 'SMTP', 'HTTPS', 'DHCP'], 2),
  sa('tech', 'What year was the first iPhone released?', '2007'),
  mc('tech', 'A "byte" of storage in binary is written with how many digits?', ['2', '4', '8', '16'], 2),
  sa('tech', 'What does AI stand for?', 'artificial intelligence'),
  mc('tech', 'Which language runs natively in web browsers?', ['Python', 'JavaScript', 'Ruby', 'Swift'], 1),
  sa('tech', 'In an email address, the part after @ is called the...', 'domain', ['domain name']),
  // Bangladesh
  mc('bangladesh', 'In which year did Bangladesh gain independence?', ['1947', '1952', '1971', '1975'], 2),
  sa('bangladesh', 'What is the capital of Bangladesh?', 'dhaka'),
  mc('bangladesh', 'Which river is known as the lifeline of Bangladesh, joining the Ganges and Brahmaputra?', ['Meghna', 'Padma', 'Jamuna', 'Surma'], 0),
  sa('bangladesh', 'Who is the national poet of Bangladesh?', 'kazi nazrul islam', ['nazrul', 'kazi nazrul']),
  mc('bangladesh', 'The Sundarbans is famous as the home of which animal?', ['Asian elephant', 'Bengal tiger', 'One-horned rhino', 'Snow leopard'], 1),
  sa('bangladesh', 'What is the national flower of Bangladesh?', 'water lily', ['shapla', 'white water lily', 'shapla flower']),
  mc('bangladesh', 'Language Movement Day, Ekushey February, is observed on which date?', ['16 December', '26 March', '21 February', '14 April'], 2),
  sa('bangladesh', 'Which Bangladeshi economist founded Grameen Bank?', 'muhammad yunus', ['yunus', 'dr muhammad yunus']),
  mc('bangladesh', 'Cox\'s Bazar is famous for having one of the world\'s longest...', ['Bridges', 'Sea beaches', 'Railways', 'Dams'], 1),
  sa('bangladesh', 'What is the currency of Bangladesh?', 'taka', ['bangladeshi taka', 'bdt']),
  mc('bangladesh', 'Which division is known for tea gardens around Sreemangal?', ['Khulna', 'Sylhet', 'Rajshahi', 'Barisal'], 1),
  sa('bangladesh', 'The national anthem of Bangladesh was written by whom?', 'rabindranath tagore', ['tagore']),
  // Sport
  mc('sport', 'How many players does a football (soccer) team field at once?', ['9', '10', '11', '12'], 2),
  sa('sport', 'In which sport would you perform a slam dunk?', 'basketball'),
  mc('sport', 'The Olympic Games are held every how many years?', ['2', '3', '4', '5'], 2),
  sa('sport', 'How many rings are on the Olympic flag?', '5', ['five']),
  mc('sport', 'In cricket, how many balls are in one over?', ['4', '5', '6', '8'], 2),
  sa('sport', 'Which country invented table tennis?', 'england', ['britain', 'united kingdom', 'uk']),
  mc('sport', 'A marathon is approximately how many kilometres?', ['26', '32', '42', '50'], 2),
  sa('sport', 'In tennis, a score of zero is called what?', 'love'),
  mc('sport', 'Which chess piece moves in an L shape?', ['Bishop', 'Rook', 'Knight', 'Queen'], 2),
  sa('sport', 'How many holes are played in a standard round of golf?', '18', ['eighteen']),
  mc('sport', 'Bangladesh\'s national sport is...', ['Cricket', 'Football', 'Kabaddi', 'Hockey'], 2),
  sa('sport', 'In badminton, the object hit over the net is called a...', 'shuttlecock', ['shuttle', 'birdie']),
  // Science, more
  mc('science', 'Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 1),
  sa('science', 'What is the chemical symbol for sodium?', 'na'),
  mc('science', 'Which part of the atom carries a negative charge?', ['Proton', 'Neutron', 'Electron', 'Nucleus'], 2),
  sa('science', 'How many minutes does light from the Sun take to reach Earth, roughly?', '8', ['eight', '8 minutes']),
  mc('science', 'Which vitamin does skin produce in sunlight?', ['Vitamin A', 'Vitamin B', 'Vitamin C', 'Vitamin D'], 3),
  sa('science', 'What is the powerhouse organelle of the cell called?', 'mitochondria', ['mitochondrion']),
  mc('science', 'Which gas makes up most of Earth\'s atmosphere?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Argon'], 1),
  sa('science', 'At what temperature Celsius does water freeze at sea level?', '0', ['zero']),
  mc('science', 'Which scientist proposed the theory of evolution by natural selection?', ['Newton', 'Darwin', 'Einstein', 'Pasteur'], 1),
  sa('science', 'What do bees collect from flowers to make honey?', 'nectar'),
  // History, more
  mc('history', 'The Roman Empire fell in the West in which century?', ['3rd', '4th', '5th', '6th'], 2),
  sa('history', 'Which country built the Great Wall?', 'china'),
  mc('history', 'Who was the British prime minister for most of World War II?', ['Neville Chamberlain', 'Winston Churchill', 'Clement Attlee', 'Anthony Eden'], 1),
  sa('history', 'In which year did the first human orbit Earth?', '1961'),
  mc('history', 'The ancient Olympic Games were held in honour of which god?', ['Apollo', 'Zeus', 'Ares', 'Poseidon'], 1),
  mc('history', 'Which civilisation wrote in cuneiform?', ['Egyptians', 'Sumerians', 'Romans', 'Aztecs'], 1),
  mc('history', 'India gained independence from Britain in which year?', ['1945', '1947', '1950', '1952'], 1),
  sa('history', 'Who led the first expedition to circumnavigate the globe, though he died on the way?', 'magellan', ['ferdinand magellan']),
  // Geography, more
  mc('geography', 'Which is the largest island in the world?', ['Borneo', 'Madagascar', 'Greenland', 'Sumatra'], 2),
  sa('geography', 'What is the capital of Australia?', 'canberra'),
  mc('geography', 'The Danube river flows into which sea?', ['Caspian Sea', 'Black Sea', 'Baltic Sea', 'Red Sea'], 1),
  sa('geography', 'Which African country has the largest population?', 'nigeria'),
  mc('geography', 'Mount Kilimanjaro is in which country?', ['Kenya', 'Ethiopia', 'Tanzania', 'Uganda'], 2),
  sa('geography', 'What is the longest mountain range on land?', 'andes', ['the andes']),
  mc('geography', 'Which US state is the Grand Canyon in?', ['Utah', 'Nevada', 'Arizona', 'Colorado'], 2),
  sa('geography', 'The island of Honshu belongs to which country?', 'japan'),
  // Tech, more
  mc('tech', 'What does "HTTP" stand for?', ['HyperText Transfer Protocol', 'High Transfer Text Process', 'HyperText Transmission Program', 'Host Transfer Text Protocol'], 0),
  sa('tech', 'How many kilobytes are in a megabyte in the binary convention?', '1024'),
  mc('tech', 'Which company makes the Snapdragon chips?', ['Intel', 'Qualcomm', 'AMD', 'Nvidia'], 1),
  sa('tech', 'What does GPS stand for?', 'global positioning system'),
  mc('tech', 'In a URL, what does the "s" in https add?', ['Speed', 'Security', 'Storage', 'Search'], 1),
  sa('tech', 'Who founded Microsoft with Paul Allen?', 'bill gates', ['gates']),
  mc('tech', 'Which of these is an operating system?', ['Chrome', 'Linux', 'Python', 'Firefox'], 1),
  sa('tech', 'What year was the World Wide Web opened to the public by CERN?', '1993'),
  // Bangladesh, more
  mc('bangladesh', 'Which district is famous for the Sixty Dome Mosque?', ['Bagerhat', 'Khulna', 'Barisal', 'Patuakhali'], 0),
  sa('bangladesh', 'What is the national fruit of Bangladesh?', 'jackfruit', ['kathal']),
  mc('bangladesh', 'The Padma Bridge connects Dhaka with which region?', ['Sylhet', 'Southwest Bangladesh', 'Chattogram hills', 'North Bengal'], 1),
  sa('bangladesh', 'Who wrote the novel Padma Nadir Majhi?', 'manik bandyopadhyay', ['manik bandopadhyay']),
  mc('bangladesh', 'Which sea borders Bangladesh to the south?', ['Arabian Sea', 'Bay of Bengal', 'Andaman Sea', 'South China Sea'], 1),
  sa('bangladesh', 'What is the largest district of Bangladesh by area?', 'rangamati'),
  mc('bangladesh', 'Ekushey February is also observed worldwide as a day for what?', ['Mother language', 'Poetry', 'Books', 'Teachers'], 0),
  sa('bangladesh', 'Which river in Bangladesh is also called the Kirtinasha?', 'padma', ['padma river']),
  // Sport, more
  mc('sport', 'How many minutes is a standard football match, without stoppage time?', ['80', '90', '100', '120'], 1),
  sa('sport', 'In which sport do players use a shuttlecock and rackets over a high net?', 'badminton'),
  mc('sport', 'Which country has won the most FIFA World Cups?', ['Germany', 'Argentina', 'Brazil', 'Italy'], 2),
  sa('sport', 'How many points is a free throw worth in basketball?', '1', ['one']),
  mc('sport', 'In chess, which piece can jump over other pieces?', ['Bishop', 'Knight', 'Rook', 'Pawn'], 1),
  sa('sport', 'Which sport is played at Wimbledon?', 'tennis'),
  mc('sport', 'A cricket Test match is scheduled for how many days?', ['3', '4', '5', '6'], 2),
  sa('sport', 'In athletics, how many metres is a standard outdoor track lap?', '400'),
  mc('science', 'Which blood vessel carries blood away from the heart?', ['Vein', 'Artery', 'Capillary', 'Valve'], 1),
  sa('geography', 'What is the capital of Canada?', 'ottawa'),
  mc('tech', 'What does "USB" stand for?', ['Universal Serial Bus', 'Unified System Bus', 'Universal Storage Base', 'User Serial Bridge'], 0),
  sa('history', 'Which wall divided a European capital until 1989?', 'berlin wall', ['the berlin wall']),
  mc('sport', 'In volleyball, how many players per team are on court?', ['5', '6', '7', '8'], 1),
  sa('bangladesh', 'What is the national animal of Bangladesh?', 'bengal tiger', ['royal bengal tiger']),
];

export function publicQuestion(entry, index, total) {
  return {
    index,
    total,
    category: entry.cat,
    question: entry.q,
    options: entry.options ? entry.options.slice() : null,
  };
}

export function answerText(entry) {
  return entry.options ? entry.options[entry.answerIndex] : entry.answer;
}

export function checkQuizAnswer(entry, text) {
  const given = normaliseAnswer(text);
  if (!given) return false;
  if (entry.options) {
    const letter = 'abcd'[entry.answerIndex];
    if (given === letter) return true;
    if (given === String(entry.answerIndex + 1)) return true;
    return normaliseAnswer(entry.options[entry.answerIndex]) === given;
  }
  return entry.accept.some((a) => normaliseAnswer(a) === given);
}

// Pick `count` distinct questions, shuffled. rng injectable for tests.
export function pickQuestions(count, rng = Math.random) {
  const pool = QUIZ_BANK.map((_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length)).map((i) => QUIZ_BANK[i]);
}
