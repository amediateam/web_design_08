import {Link,useLocation} from 'react-router-dom'
// V2: sitemap evidence is not evidence of page content.
export default function UnrecoveredPage(){const {pathname}=useLocation();return <main className="shell section"><h1>Content not recovered</h1><p>This address was listed in the production sitemap. Its page contents and behavior have not been recovered.</p><code>{pathname}</code><p><Link to={pathname.startsWith('/legal/')?'/legal':'/'}>Back to preview</Link></p></main>}
