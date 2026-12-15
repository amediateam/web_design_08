import {partners} from '../config/content'
export default function Partners(){return <section id="partners" className="shell section partners"><h2>Partner section</h2><p>Names observed in the original public page; no affiliation claimed by this preview.</p><ul className="partner-list partners-grid">{partners.map(name=><li className="partner" key={name}>{name}</li>)}</ul></section>}
