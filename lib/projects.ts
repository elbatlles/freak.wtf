export type ProjectGroup = 'work' | 'building' | 'freelance' | 'learning'

export interface ProjectLink {
  kind: 'website' | 'source'
  href: string
}

export interface Project {
  id: string
  name: string
  period: string
  group: ProjectGroup
  /** Key of the long description in the `works` messages */
  textKey: string
  /** Key of the translated name in the `works` messages, when it has one */
  nameKey?: string
  stack: string
  links: ProjectLink[]
  images: { src: string; width: number; height: number }[]
  video?: string
  /** Key inside `works.cases`: the problem, my role and the outcome */
  caseKey?: string
}

const image = (file: string, width: number, height: number) => ({
  src: `/images/works/${file}.png`,
  width,
  height
})

/** In the order the "next project" link follows */
export const PROJECTS: Project[] = [
  {
    id: 'travelport',
    name: 'Travelport',
    period: '2022 –',
    group: 'work',
    textKey: 'textTravelport',
    stack: 'TypeScript, React, Node.js, REST APIs, .NET',
    links: [],
    images: [],
    video: 'https://www.youtube-nocookie.com/embed/UWuocEtI6vc'
  },
  {
    id: 'kumux',
    name: 'Kumux',
    period: '2020 – 2021',
    group: 'work',
    textKey: 'textKumux',
    stack: 'JavaScript, Gatsby',
    links: [{ kind: 'website', href: 'https://www.kumux.io/' }],
    images: [image('kumux_1', 1426, 851), image('kumux_2', 1479, 928)]
  },
  {
    id: 'appKumux',
    name: 'Kumux App',
    period: '2020 – 2021',
    group: 'work',
    textKey: 'textAppKumux',
    stack: 'React, JavaScript',
    links: [{ kind: 'website', href: 'https://app.kumux.io/login' }],
    images: [image('kumux_2', 1479, 928), image('kumux_1', 1426, 851)],
    video: 'https://www.youtube-nocookie.com/embed/R33ZpQ4uqZY?start=38'
  },
  {
    id: 'aqdindustrial',
    name: 'AQD Industrial',
    period: '2019',
    group: 'work',
    textKey: 'textAQD',
    stack: 'PHP, PrestaShop',
    links: [{ kind: 'website', href: 'https://www.industrialproduct.es/' }],
    images: [image('aqd_1', 1455, 911), image('aqd_2', 1555, 848)]
  },
  {
    id: 'littlebox',
    name: 'Littlebox',
    period: '2018',
    group: 'work',
    textKey: 'textLittlebox',
    stack: 'PHP, PrestaShop',
    links: [{ kind: 'website', href: 'https://www.littlebox-shop.com/' }],
    images: [image('littlebox_1', 1600, 820), image('littlebox_2', 1500, 895)]
  },
  {
    id: 'beefy-guardian',
    name: 'beefy-guardian',
    period: '2025 –',
    group: 'building',
    textKey: 'textBeefyGuardian',
    stack: 'TypeScript, Node.js, SQLite, ethers, Next.js',
    links: [],
    images: [],
    caseKey: 'beefyGuardian'
  },
  {
    id: 'norepdetect',
    name: 'NoRepDetect',
    period: '2026 –',
    group: 'building',
    textKey: 'textNoRepDetect',
    stack: 'Python, FastAPI, MediaPipe, YOLO, React',
    links: [],
    images: [image('norepdetect_1', 1440, 900)],
    caseKey: 'noRepDetect'
  },
  {
    id: 'pideme',
    name: 'Pídeme',
    period: '2021 – 2022',
    group: 'freelance',
    textKey: 'textPideme',
    stack: 'PHP, Laravel',
    links: [{ kind: 'website', href: 'https://www.pideme.es/' }],
    images: [image('pideme_1', 1400, 891), image('pideme_2', 1600, 704)],
    caseKey: 'pideme'
  },
  {
    id: 'media',
    name: 'IA-Prevent',
    period: '2021 – 2022',
    group: 'freelance',
    textKey: 'textMedia',
    stack: 'React, Gatsby, Strapi',
    links: [],
    images: [image('iaprevent_1', 1600, 734), image('iaprevent_2', 1600, 816)]
  },
  {
    id: 'personalweb',
    name: 'Web personal',
    nameKey: 'namePersonal',
    period: '2021 – 2022',
    group: 'freelance',
    textKey: 'textPersonal',
    stack: 'TypeScript, Next.js',
    links: [
      {
        kind: 'website',
        href: 'https://angelbatlles-git-main-elbatlles.vercel.app/'
      },
      { kind: 'source', href: 'https://github.com/elbatlles/webnueva/' }
    ],
    images: [image('web_1', 1600, 749), image('web_2', 1600, 724)]
  },
  {
    id: 'avocadoshop',
    name: 'Avocado Shop',
    period: '2021',
    group: 'learning',
    textKey: 'textAvocado',
    stack: 'React, Next.js',
    links: [{ kind: 'website', href: 'https://nextjs-tienda-two.vercel.app/' }],
    images: [image('avocado', 1576, 774)]
  },
  {
    id: 'weatherapp',
    name: 'WeatherApp',
    period: '2021',
    group: 'learning',
    textKey: 'textWeatherApp',
    stack: 'JavaScript, React, Redux, Jest',
    links: [{ kind: 'website', href: 'https://weatherapp-theta.vercel.app/' }],
    images: [image('weather_1', 1270, 742), image('weather_2', 1582, 628)]
  },
  {
    id: 'cryptoTracker',
    name: 'CryptoTracker',
    period: '2021',
    group: 'learning',
    textKey: 'textCryptoTracker',
    stack: 'JavaScript, React Native',
    links: [
      { kind: 'source', href: 'https://github.com/elbatlles/cryptotracker/' }
    ],
    images: [
      image('cryptotraker_1', 390, 849),
      image('cryptotraker_2', 377, 829)
    ]
  },
  {
    id: 'scrapper',
    name: 'Scrapper JS',
    period: '2021',
    group: 'learning',
    textKey: 'textScrapper',
    stack: 'JavaScript, Selenium',
    links: [
      { kind: 'source', href: 'https://github.com/elbatlles/scrapperjs' }
    ],
    images: []
  },
  {
    id: 'solidary',
    name: 'Landing solidaria',
    nameKey: 'titleHelp',
    period: '2021',
    group: 'learning',
    textKey: 'texthelp',
    stack: 'HTML, CSS, Tailwind CSS',
    links: [{ kind: 'website', href: 'https://unainktatto.vercel.app/' }],
    images: []
  }
]

export const getProject = (id: string) => {
  const project = PROJECTS.find(p => p.id === id)
  if (!project) throw new Error(`Unknown project: ${id}`)
  return project
}
