import {test,expect} from '@playwright/test'
import {revealAt} from '../../src/recovery/v81/reveal'
import data from '../../src/recovery/v81/reveal-data.json'
test('V8.1 reveal sample positions and local interpolation',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/__recovery/visual');await page.locator('.v7-layout').waitFor()
 for(const s of data.samples){
  await page.evaluate(y=>scrollTo(0,y),s.scroll);await page.waitForTimeout(80)
  const a=await page.locator('canvas.v7-reveal-canvas').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,documentY:r.y+scrollY}}))
  expect(a.length).toBe(2);for(let j=0;j<2;j++){expect(Math.abs(a[j].x-s.canvases[j].x)).toBeLessThanOrEqual(1);expect(Math.abs(a[j].documentY-s.canvases[j].documentY)).toBeLessThanOrEqual(1);expect(revealAt(s.scroll,j)).toEqual(s.canvases[j])}
 }
 const a=revealAt(0,0),b=revealAt(1717,0),m=revealAt(858.5,0);expect(m.documentY).toBeCloseTo((a.documentY+b.documentY)/2,8)
})
