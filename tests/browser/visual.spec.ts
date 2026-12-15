import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const layout=JSON.parse(readFileSync(new URL('../../src/recovery/v7/layout.json',import.meta.url),'utf8')) as typeof import('../../src/recovery/v7/layout.json')
for(const [name,p] of Object.entries({desktop:layout.desktop,mobile:layout.mobile})){
 test('V7 sampled layout '+name,async({page})=>{
  await page.setViewportSize({width:p.width,height:p.height});const errors:string[]=[],external:string[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/'))external.push(r.url())})
  await page.goto('/__recovery/visual');await expect(page.locator('.v7-layout')).toHaveAttribute('data-profile','measured')
  const first=await page.evaluate(()=>({height:document.documentElement.scrollHeight,hero:document.querySelector('#hero-story')!.getBoundingClientRect().toJSON(),sections:['hold','spend','why','how','join'].map(id=>({id,...document.querySelector('#'+id)!.getBoundingClientRect().toJSON()})),canvas:document.querySelector<HTMLCanvasElement>('#scene-canvas')!.width}))
  expect(Math.abs(first.height-p.scrollHeight)).toBeLessThanOrEqual(1);expect(first.hero.height).toBe(p.height);expect(first.hero.width).toBe(p.width);expect(first.canvas).toBe(p.width)
  for(const s of first.sections){const e=p.sections[s.id as keyof typeof p.sections];expect(Math.abs(s.y-e.y)).toBeLessThan(1);expect(Math.abs(s.height-e.h)).toBeLessThan(1)}
  const checkpoints=name==='desktop'?layout.desktopCheckpoints:layout.mobileCheckpoints
  for(const s of checkpoints){await page.evaluate(y=>window.scrollTo(0,y),s.y);await page.waitForTimeout(50);const top=await page.locator('#hero-story').evaluate(e=>e.getBoundingClientRect().top);expect(Math.abs(top-s.heroTop)).toBeLessThan(1.1)}
  await page.evaluate(()=>window.scrollTo(0,0));await page.getByRole('button',{name:'Motion fixture'}).click();await expect(page.getByRole('button',{name:'Stop fixture'})).toBeVisible();await page.getByRole('button',{name:'Stop fixture'}).click()
  expect(errors).toEqual([]);expect(external).toEqual([])
 })
}
