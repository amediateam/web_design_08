import Header from '../components/Header'
import Hero from '../components/Hero'
import AccountSection from '../components/AccountSection'
import FeatureGrid from '../components/FeatureGrid'
import Partners from '../components/Partners'
import JoinSection from '../components/JoinSection'
import Footer from '../components/Footer'
import {accounts,benefits,capabilities} from '../config/content'
export default function HomePage(){return <><Header/><main><Hero/>{accounts.map(account=><AccountSection key={account.id} {...account}/>)}<FeatureGrid id="why" title="Benefits" items={benefits}/><FeatureGrid id="how" title="Technical concepts" items={capabilities}/><Partners/><JoinSection/></main><Footer/></>}
