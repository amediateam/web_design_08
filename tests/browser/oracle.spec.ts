import {test,expect} from '@playwright/test'
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test('V4 differential fixture comparisons '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);const errors:string[]=[];const external:string[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/'))external.push(r.url())})
  await page.goto('/__recovery/oracle')
  const report=JSON.parse(await page.getByTestId('oracle-report').innerText({timeout:15000}))
  console.log('V4_BROWSER_COMPARISON',JSON.stringify({viewport,report}))
  expect(report.rad).toBe(81);expect(report.spring).toBe(1458);expect(report.phone).toBe(228);expect(report.timeline).toBe(210);expect(report.scrollChecks).toBe(42)
  expect(report.maxRad).toBeLessThan(1e-12);expect(report.maxSpring).toBeLessThan(1e-12);expect(report.maxPhone).toBeLessThan(1e-12);expect(report.maxTimeline).toBeLessThan(1e-5);expect(report.maxTiming).toBeLessThan(1e-10);expect(report.maxScrollError).toBeLessThan(1e-5);expect(report.maxScrollBoundsError).toBeLessThan(1e-8)
  expect(errors).toEqual([]);expect(external).toEqual([])
 })
}
