// TODO: inferred from build. Public section roles only; wording and layout are independently authored.
export const accounts = [
 {id:'hold', label:'Vault', title:'Keep assets separate', description:'A concept for an account dedicated to holding digital assets.', items:['Account overview','Separate balances','Recovery concept']},
 {id:'spend', label:'Smart Account', title:'A separate spending space', description:'A concept for a daily-use account with payment controls.', items:['Spending overview','Verification concept','Card controls']}
] as const
export const benefits = ['Asset ownership','Everyday payments','Simplified asset transfers','Balance rewards']
export const capabilities = ['Distributed key security','Mobile payments','Bitcoin privacy','Two-account model','Cross-network transfers','Reward mechanisms','Network fee handling']
export const partners = ['DFNS','M0','Rhino.fi','Biconomy','Rain','Fuze Finance']
