import {Link} from 'react-router-dom'
import {legalDocuments} from '../config/routes'
// Eight links and two sections confirmed; grouping and labels in this preview are inferred.
export default function LegalPage(){return <main className="shell section"><Link to="/">Home</Link><h1>Legal index preview</h1><p>Documents are not reproduced. Consult the original service for its current agreements.</p>{[legalDocuments.slice(0,2),legalDocuments.slice(2)].map((docs,i)=><section className="legal-section" key={i}><h2>{i===0?'General documents':'Account documents'}</h2><ul className="legal-list">{docs.map(({path,label})=><li className="legal-item" key={path}><Link to={path}>{label}</Link> — content not recovered</li>)}</ul></section>)}</main>}
