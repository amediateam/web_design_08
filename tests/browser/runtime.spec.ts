import {test,expect} from '@playwright/test'
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test('V6 transform and lifecycle '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);const errors:string[]=[],external:string[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/'))external.push(r.url())})
  await page.goto('/__recovery/runtime');const report=JSON.parse(await page.getByTestId('v6-report').innerText())
  console.log('V6_BROWSER',JSON.stringify({viewport,report}))
  expect(report.poseChecks).toBe(567);expect(report.meshChecks).toBe(648);expect(report.frameChecks).toBe(1296);expect(report.mediaChecks).toBe(14)
  expect(report.poseMax).toBeLessThan(1e-10);expect(report.meshMax).toBeLessThan(1e-10);expect(report.frameMax).toBeLessThan(1e-10)
  expect(errors).toEqual([]);expect(external).toEqual([])
 })
}
