import Head from 'next/head'

type Props = {
  title?: string
  children: React.ReactNode
}
const Layout: React.FC<Props> = ({ children, title }) => (
  <article className="page-enter">
    {title && (
      <Head>
        <title>{`${title} - Angel Batlles`}</title>
        <meta name="twitter:title" content={title} />
        <meta property="og:title" content={title} />
      </Head>
    )}
    {children}
  </article>
)

export default Layout
