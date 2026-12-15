import {test,expect} from '@playwright/test'
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test('scene parameter and mathematical comparisons '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);const errors:string[]=[];const external:string[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/'))external.push(r.url())})
  await page.goto('/__recovery/scene');const report=JSON.parse(await page.getByTestId('scene-report').innerText())
  expect(report.camera).toEqual([35,1,0.1,100]);expect(report.lights).toEqual([2.4,0.7]);expect(report.material).toEqual([0.5,0,15853289,0]);expect(report.projectionChecks).toBe(750);expect(report.easingChecks).toBe(210);expect(report.maxProjectionError).toBeLessThan(1e-10);expect(report.maxEasingError).toBeLessThan(1e-5);expect(report.cleanupChecks).toBe(3)
  console.log('SCENE_COMPARISON',JSON.stringify({viewport,report}));expect(errors).toEqual([]);expect(external).toEqual([])
 })
}
test('synthetic renderer starts and stops or explicitly reports unavailable WebGL',async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/__recovery/scene');await page.getByRole('button',{name:'Start synthetic renderer'}).click();await expect(page.getByRole('status')).toHaveText(/synthetic renderer ready|WebGL unavailable/);console.log('WEBGL_RESULT',await page.getByRole('status').innerText());await page.getByRole('button',{name:'Stop renderer'}).click();await expect(page.getByRole('status')).toHaveText('stopped')})
