export const continents = [
  {
    id: 'europe', title: { ru: 'Европа', en: 'Europe' },
    hotelIds: ['ritz-paris', 'estherea', 'sacher'],
    story: {
      ru: 'Завтрак на Вандомской площади, прогулка вдоль каналов Амстердама или вечер в Венской опере.',
      en: 'Breakfast on Place Vendôme, a walk along the canals of Amsterdam or a night at the Vienna State Opera.',
    },
  },
  {
    id: 'asia', title: { ru: 'Азия', en: 'Asia' },
    hotelIds: ['soneva-fushi', 'marina-bay-sands', 'oberoi-udaivilas'],
    story: {
      ru: 'Вилла на Мальдивах, огни Сингапура или дворец на берегу озера Пичола.',
      en: 'An island villa in the Maldives, Singapore’s skyline or a palace by Lake Pichola.',
    },
  },
  {
    id: 'north-america', title: { ru: 'Северная Америка', en: 'North America' },
    hotelIds: ['fairmont-banff-springs', 'the-plaza', 'four-seasons-mexico-city'],
    story: {
      ru: 'Из Скалистых гор к аллеям Центрального парка и зелёным дворикам Мехико.',
      en: 'From the Canadian Rockies to the paths of Central Park and the leafy courtyards of Mexico City.',
    },
  },
  {
    id: 'south-america', title: { ru: 'Южная Америка', en: 'South America' },
    hotelIds: ['copacabana-palace', 'palacio-nazarenas', 'alvear-palace'],
    story: {
      ru: 'Пляжи Рио, старые улицы Куско и танго на площадях Буэнос-Айреса.',
      en: 'Rio’s beaches, the old streets of Cusco and tango in the squares of Buenos Aires.',
    },
  },
  {
    id: 'africa', title: { ru: 'Африка', en: 'Africa' },
    hotelIds: ['giraffe-manor', 'la-mamounia', 'zuri-zanzibar'],
    story: {
      ru: 'Встречайте утро с жирафами в Найроби, в садах Марракеша или у океана на Занзибаре.',
      en: 'Wake up to giraffes in Nairobi, gardens in Marrakech or the ocean in Zanzibar.',
    },
  },
  {
    id: 'australia', title: { ru: 'Австралия', en: 'Australia' },
    hotelIds: ['park-hyatt-sydney', 'ritz-carlton-melbourne', 'the-calile-hotel'],
    story: {
      ru: 'Прогуляйтесь по гавани Сиднея, загляните в кофейни Мельбурна или проведите день у бассейна в Брисбене.',
      en: 'Walk along Sydney Harbour, explore Melbourne’s cafés or spend a day by the pool in Brisbane.',
    },
  },
  {
    id: 'oceania', title: { ru: 'Океания', en: 'Oceania' },
    hotelIds: ['four-seasons-bora-bora', 'eichardts-private-hotel', 'sheraton-waikiki'],
    story: {
      ru: 'Лагуны Бора-Бора, горы Новой Зеландии и тихоокеанские волны у пляжа Вайкики.',
      en: 'The lagoons of Bora Bora, the mountains of New Zealand and the Pacific surf at Waikiki Beach.',
    },
  },
] as const

export function wrapContinent(index: number) {
  return (index % continents.length + continents.length) % continents.length
}
