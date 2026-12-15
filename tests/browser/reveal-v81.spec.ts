import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync(new URL('../../src/recovery/v81/reveal-data.json',import.meta.url),'utf8')) as typeof import('../../src/recovery/v81/reveal-data.json')
test('V8.1 reveal sample positions and local interpolation',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/__recovery/visual');await page.locator('.v7-layout').waitFor()
 for(const s of data.samples){
  await page.evaluate(y=>scrollTo(0,y),s.scroll);await page.waitForTimeout(80)
  const a=await page.locator('canvas.v7-reveal-canvas').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,documentY:r.y+scrollY}}))
  expect(a.length).toBe(2);for(let j=0;j<2;j++){expect(Math.abs(a[j].x-s.canvases[j].x)).toBeLessThanOrEqual(1);expect(Math.abs(a[j].documentY-s.canvases[j].documentY)).toBeLessThanOrEqual(1)}
 }
 const scroll=3000;await page.evaluate(y=>scrollTo(0,y),scroll);await page.waitForTimeout(80)
 const a=data.samples[1],b=data.samples[2],t=(scroll-a.scroll)/(b.scroll-a.scroll)
 const actual=await page.locator('canvas.v7-reveal-canvas').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,documentY:r.y+scrollY}}))
 for(let j=0;j<2;j++)for(const k of ['x','documentY'] as const)expect(Math.abs(actual[j][k]-(a.canvases[j][k]+(b.canvases[j][k]-a.canvases[j][k])*t))).toBeLessThanOrEqual(1)
})
