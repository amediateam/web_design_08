import {test,expect} from '@playwright/test'
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test('V5 controlled oracle differential '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);const errors:string[]=[],external:string[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/'))external.push(r.url())})
  await page.goto('/__recovery/geometry');const report=JSON.parse(await page.getByTestId('v5-report').innerText())
  console.log('V5_BROWSER',JSON.stringify({viewport,report}))
  expect(report.flipChecks).toBe(678);expect(report.flipMax).toBeLessThan(1e-10)
  expect(report.phoneChecks).toBe(134);expect(report.phoneMismatch).toBe(0)
  expect(report.timelineChecks).toBe(180);expect(report.timelineMismatch).toBe(0);expect(report.timingMax).toBeLessThan(1e-10)
  expect(report.boundsChecks).toBe(108);expect(report.boundsMax).toBeLessThan(1e-10)
  expect(errors).toEqual([]);expect(external).toEqual([])
 })
}
