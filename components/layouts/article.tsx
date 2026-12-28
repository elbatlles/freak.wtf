import { motion } from 'framer-motion'
import { GridItemStyle } from '../GridItem/grid-item'

export const variants = {
  hidden: { opacity: 0, x: 0, y: 20 },
  enter: { opacity: 1, x: 0, y: 0 },
  exit: { opacity: 0, x: -0, y: 20 }
}

const MotionArticle = motion.article

type Props = {
  /** Unused: page metadata comes from lib/use-page-seo */
  title?: string
  children: React.ReactNode
}
const Layout: React.FC<Props> = ({ children }) => (
  <MotionArticle
    initial="hidden"
    animate="enter"
    exit="exit"
    variants={variants}
    transition={{ duration: 0.4, ease: 'easeInOut' }}
    style={{ position: 'relative', minHeight: 'calc(100vh - 140px)' }}
  >
    {children}

    <GridItemStyle />
  </MotionArticle>
)

export default Layout
