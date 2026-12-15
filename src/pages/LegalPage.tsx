import {Link} from 'react-router-dom'
import {legalCategories} from '../config/content'
// TODO: inferred from build. Document destinations and texts not recovered.
export default function LegalPage(){return <main className="shell section"><Link to="/">Home</Link><h1>Legal index preview</h1><p>Documents are not reproduced. Consult the original service for its current agreements.</p><ul>{legalCategories.map(item=><li key={item}>{item} — not recovered</li>)}</ul></main>}