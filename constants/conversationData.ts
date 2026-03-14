import { ConversationScenario, Language, Level } from '@/types';

const turkishConversations: ConversationScenario[] = [
  {
    id: 'tr_conv_a1_01',
    language: 'turkish',
    level: 'A1',
    title: 'At the Cafe',
    description: 'Order a drink at a Turkish cafe',
    context: 'You walk into a cafe. The waiter greets you.',
    turns: [
      { speaker: 'app', text: 'Hoş geldiniz! Ne içmek istersiniz?', translation: 'Welcome! What would you like to drink?' },
      { speaker: 'user', text: '', translation: 'I would like a tea, please.', acceptableResponses: ['bir çay istiyorum', 'çay istiyorum', 'bir çay lütfen', 'çay lütfen'], hint: 'çay = tea, istiyorum = I want' },
      { speaker: 'app', text: 'Şekerli mi şekersiz mi?', translation: 'With sugar or without sugar?' },
      { speaker: 'user', text: '', translation: 'Without sugar, please.', acceptableResponses: ['şekersiz lütfen', 'şekersiz', 'şekersiz istiyorum'], hint: 'şekersiz = without sugar' },
      { speaker: 'app', text: 'Tabii, hemen getiriyorum!', translation: 'Of course, I will bring it right away!' },
    ],
  },
  {
    id: 'tr_conv_a1_02',
    language: 'turkish',
    level: 'A1',
    title: 'Meeting Someone',
    description: 'Introduce yourself to a new person',
    context: 'You meet someone new at a language exchange event.',
    turns: [
      { speaker: 'app', text: 'Merhaba! Benim adım Ali. Senin adın ne?', translation: 'Hello! My name is Ali. What is your name?' },
      { speaker: 'user', text: '', translation: 'Hello! My name is [your name]. Nice to meet you.', acceptableResponses: ['merhaba', 'benim adım', 'memnun oldum', 'tanıştığımıza memnun oldum'], hint: 'Benim adım... Memnun oldum.' },
      { speaker: 'app', text: 'Memnun oldum! Nerelisin?', translation: 'Nice to meet you! Where are you from?' },
      { speaker: 'user', text: '', translation: 'I am from [country].', acceptableResponses: ['ben', 'liyim', 'lıyım', 'dayım', 'denim', 'den geliyorum'], hint: 'Ben [country]liyim / [Country]den geliyorum' },
      { speaker: 'app', text: 'Çok güzel! Türkçe öğreniyor musun?', translation: 'Very nice! Are you learning Turkish?' },
      { speaker: 'user', text: '', translation: 'Yes, I am learning Turkish.', acceptableResponses: ['evet', 'türkçe öğreniyorum', 'evet öğreniyorum'], hint: 'Evet, Türkçe öğreniyorum.' },
    ],
  },
  {
    id: 'tr_conv_a2_01',
    language: 'turkish',
    level: 'A2',
    title: 'At the Market',
    description: 'Buy groceries at a Turkish market',
    context: 'You are at a local market buying vegetables.',
    turns: [
      { speaker: 'app', text: 'Buyurun, ne arıyorsunuz?', translation: 'Welcome, what are you looking for?' },
      { speaker: 'user', text: '', translation: 'I need tomatoes and peppers.', acceptableResponses: ['domates ve biber istiyorum', 'domates istiyorum', 'domates ve biber lazım', 'domates ve biber'], hint: 'domates = tomatoes, biber = peppers' },
      { speaker: 'app', text: 'Domateslerin kilosu on lira. Kaç kilo istersiniz?', translation: 'Tomatoes are ten lira per kilo. How many kilos would you like?' },
      { speaker: 'user', text: '', translation: 'Two kilos please.', acceptableResponses: ['iki kilo lütfen', 'iki kilo', 'iki kilo istiyorum'], hint: 'iki = two, kilo = kilo' },
      { speaker: 'app', text: 'Başka bir şey ister misiniz?', translation: 'Would you like anything else?' },
      { speaker: 'user', text: '', translation: 'No, that is all. Thank you.', acceptableResponses: ['hayır teşekkürler', 'hayır bu kadar', 'bu kadar teşekkürler', 'hayır teşekkür ederim'], hint: 'hayır = no, teşekkürler = thank you' },
    ],
  },
  {
    id: 'tr_conv_b1_01',
    language: 'turkish',
    level: 'B1',
    title: 'Making Plans',
    description: 'Discuss weekend plans with a friend',
    context: 'Your friend calls you to make weekend plans.',
    turns: [
      { speaker: 'app', text: 'Bu hafta sonu ne yapmak istiyorsun? Hava çok güzel olacakmış.', translation: 'What do you want to do this weekend? The weather is supposed to be very nice.' },
      { speaker: 'user', text: '', translation: 'We could go to the beach or have a picnic in the park.', acceptableResponses: ['sahile gidebiliriz', 'parkta piknik yapabiliriz', 'sahil', 'piknik'], hint: 'sahil = beach, piknik yapmak = to have a picnic' },
      { speaker: 'app', text: 'Piknik fikri çok güzel! Saat kaçta buluşalım?', translation: 'The picnic idea is great! What time shall we meet?' },
      { speaker: 'user', text: '', translation: 'Let us meet at eleven in the morning.', acceptableResponses: ['sabah on birde buluşalım', 'saat on birde', 'on birde buluşalım', 'sabah 11de'], hint: 'buluşalım = let us meet' },
      { speaker: 'app', text: 'Tamam, ben salata ve meyve getiririm. Sen ne getirirsin?', translation: 'OK, I will bring salad and fruit. What will you bring?' },
      { speaker: 'user', text: '', translation: 'I will bring bread and cheese.', acceptableResponses: ['ekmek ve peynir getiririm', 'ben ekmek getiririm', 'ekmek ve peynir', 'peynir getiririm'], hint: 'ekmek = bread, peynir = cheese, getirmek = to bring' },
    ],
  },
];

const spanishConversations: ConversationScenario[] = [
  {
    id: 'es_conv_a1_01',
    language: 'spanish',
    level: 'A1',
    title: 'At a Restaurant',
    description: 'Order food at a Spanish restaurant',
    context: 'You are at a restaurant in Madrid.',
    turns: [
      { speaker: 'app', text: '¡Buenas tardes! ¿Qué desea pedir?', translation: 'Good afternoon! What would you like to order?' },
      { speaker: 'user', text: '', translation: 'I would like the soup, please.', acceptableResponses: ['quiero la sopa', 'la sopa por favor', 'me gustaría la sopa', 'quiero sopa'], hint: 'quiero = I want, sopa = soup' },
      { speaker: 'app', text: '¿Y para beber?', translation: 'And to drink?' },
      { speaker: 'user', text: '', translation: 'Water, please.', acceptableResponses: ['agua por favor', 'agua', 'quiero agua'], hint: 'agua = water' },
      { speaker: 'app', text: '¡Perfecto! Enseguida se lo traigo.', translation: 'Perfect! I will bring it right away.' },
    ],
  },
  {
    id: 'es_conv_a2_01',
    language: 'spanish',
    level: 'A2',
    title: 'Asking for Directions',
    description: 'Ask for directions in a Spanish city',
    context: 'You are lost and ask a local for help.',
    turns: [
      { speaker: 'app', text: '¡Hola! ¿En qué puedo ayudarte?', translation: 'Hello! How can I help you?' },
      { speaker: 'user', text: '', translation: 'Where is the train station?', acceptableResponses: ['dónde está la estación de tren', 'dónde está la estación', 'la estación de tren'], hint: 'dónde está = where is, estación de tren = train station' },
      { speaker: 'app', text: 'Sigue recto dos calles y luego gira a la derecha.', translation: 'Go straight two blocks and then turn right.' },
      { speaker: 'user', text: '', translation: 'Thank you very much!', acceptableResponses: ['muchas gracias', 'gracias', 'muchísimas gracias'], hint: 'gracias = thank you' },
    ],
  },
];

const frenchConversations: ConversationScenario[] = [
  {
    id: 'fr_conv_a1_01',
    language: 'french',
    level: 'A1',
    title: 'At the Bakery',
    description: 'Buy bread at a French bakery',
    context: 'You walk into a boulangerie in Paris.',
    turns: [
      { speaker: 'app', text: 'Bonjour ! Qu\'est-ce que je vous sers ?', translation: 'Hello! What can I get you?' },
      { speaker: 'user', text: '', translation: 'I would like a baguette, please.', acceptableResponses: ['je voudrais une baguette', 'une baguette s\'il vous plaît', 'une baguette', 'je veux une baguette'], hint: 'je voudrais = I would like, baguette = baguette' },
      { speaker: 'app', text: 'Autre chose ?', translation: 'Anything else?' },
      { speaker: 'user', text: '', translation: 'And two croissants, please.', acceptableResponses: ['et deux croissants', 'deux croissants s\'il vous plaît', 'deux croissants'], hint: 'deux = two, croissant' },
      { speaker: 'app', text: 'Ça fait trois euros cinquante.', translation: 'That will be three euros fifty.' },
    ],
  },
  {
    id: 'fr_conv_a2_01',
    language: 'french',
    level: 'A2',
    title: 'At the Hotel',
    description: 'Check into a French hotel',
    context: 'You arrive at a hotel in Lyon.',
    turns: [
      { speaker: 'app', text: 'Bonsoir, bienvenue à l\'hôtel. Avez-vous une réservation ?', translation: 'Good evening, welcome to the hotel. Do you have a reservation?' },
      { speaker: 'user', text: '', translation: 'Yes, I have a reservation under the name...', acceptableResponses: ['oui j\'ai une réservation', 'oui une réservation', 'j\'ai une réservation au nom de'], hint: 'j\'ai une réservation = I have a reservation' },
      { speaker: 'app', text: 'Très bien. C\'est pour combien de nuits ?', translation: 'Very well. For how many nights?' },
      { speaker: 'user', text: '', translation: 'Three nights, please.', acceptableResponses: ['trois nuits', 'pour trois nuits', 'trois nuits s\'il vous plaît'], hint: 'trois = three, nuits = nights' },
    ],
  },
];

const englishConversations: ConversationScenario[] = [
  {
    id: 'en_conv_a1_01',
    language: 'english',
    level: 'A1',
    title: 'At the Airport',
    description: 'Check in at the airport',
    context: 'You are at the airport check-in counter.',
    turns: [
      { speaker: 'app', text: 'Good morning. May I see your passport and ticket, please?', translation: 'Good morning. May I see your passport and ticket, please?' },
      { speaker: 'user', text: '', translation: 'Here you go. / Here is my passport.', acceptableResponses: ['here you go', 'here is my passport', 'here', 'yes here you go', 'of course'], hint: 'Here you go / Here is my passport' },
      { speaker: 'app', text: 'Would you like a window seat or an aisle seat?', translation: 'Would you like a window seat or an aisle seat?' },
      { speaker: 'user', text: '', translation: 'A window seat, please.', acceptableResponses: ['window seat please', 'a window seat', 'window seat', 'i would like a window seat'], hint: 'window seat / aisle seat' },
    ],
  },
];

const allConversations: ConversationScenario[] = [
  ...turkishConversations,
  ...spanishConversations,
  ...frenchConversations,
  ...englishConversations,
];

export function getConversationsForLanguage(language: Language, level?: Level): ConversationScenario[] {
  let filtered = allConversations.filter((c) => c.language === language);
  if (level) {
    filtered = filtered.filter((c) => c.level === level);
  }
  return filtered;
}

export function getConversationById(id: string): ConversationScenario | undefined {
  return allConversations.find((c) => c.id === id);
}
