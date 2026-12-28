/**
 * Machine-readable facts about each `/projects/<slug>` page, shared by the
 * page metadata, the sitemap and llms.txt. Add an entry with every new page.
 */
export interface Project {
  slug: string
  name: string
  /** Key of the description inside the `works` messages */
  textKey: string
  period: string
  stack: string[]
  image?: string
}

export const PROJECTS: Project[] = [
  {
    slug: 'travelport',
    name: 'Travelport',
    textKey: 'textTravelport',
    period: '2022 – present',
    stack: ['TypeScript', 'React', 'Node.js', 'REST APIs', '.NET']
  },
  {
    slug: 'pideme',
    name: 'Pídeme',
    textKey: 'textPideme',
    period: '2021-2022',
    stack: ['PHP', 'Laravel'],
    image: '/images/works/pideme_1.png'
  },
  {
    slug: 'media',
    name: 'IA-Prevent',
    textKey: 'textMedia',
    period: '2021-2022',
    stack: ['React', 'Gatsby', 'Strapi'],
    image: '/images/works/iaprevent_1.png'
  },
  {
    slug: 'personalweb',
    name: 'Web personal',
    textKey: 'textPersonal',
    period: '2021-2022',
    stack: ['TypeScript', 'Next.js'],
    image: '/images/works/web_1.png'
  },
  {
    slug: 'kumux',
    name: 'Kumux',
    textKey: 'textKumux',
    period: '2020-2021',
    stack: ['JavaScript', 'Gatsby'],
    image: '/images/works/kumux_1.png'
  },
  {
    slug: 'appKumux',
    name: 'Kumux App',
    textKey: 'textAppKumux',
    period: '2020-2021',
    stack: ['React', 'JavaScript'],
    image: '/images/works/kumux_2.png'
  },
  {
    slug: 'aqdindustrial',
    name: 'AQD Industrial',
    textKey: 'textAQD',
    period: '2019',
    stack: ['PHP', 'PrestaShop'],
    image: '/images/works/aqd_1.png'
  },
  {
    slug: 'littlebox',
    name: 'Littlebox',
    textKey: 'textLittlebox',
    period: '2018',
    stack: ['PHP', 'PrestaShop'],
    image: '/images/works/littlebox_1.png'
  },
  {
    slug: 'avocadoshop',
    name: 'Avocado Shop',
    textKey: 'textAvocado',
    period: '2021',
    stack: ['React', 'Next.js'],
    image: '/images/works/avocado.png'
  },
  {
    slug: 'weatherapp',
    name: 'WeatherApp',
    textKey: 'textWeatherApp',
    period: '2021',
    stack: ['JavaScript', 'React', 'Jest', 'Redux'],
    image: '/images/works/weather_1.png'
  },
  {
    slug: 'cryptoTracker',
    name: 'CryptoTracker',
    textKey: 'textCryptoTracker',
    period: '2021',
    stack: ['JavaScript', 'React Native'],
    image: '/images/works/cryptotraker_1.png'
  },
  {
    slug: 'scrapper',
    name: 'Scrapper JS',
    textKey: 'textScrapper',
    period: '2021',
    stack: ['JavaScript', 'Selenium']
  },
  {
    slug: 'solidary',
    name: 'Landing solidaria',
    textKey: 'texthelp',
    period: '2021',
    stack: ['HTML', 'CSS', 'Tailwind CSS']
  }
]
