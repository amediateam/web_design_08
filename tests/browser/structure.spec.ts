import {test,expect} from '@playwright/test'
for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:844,height:390}]){
 test('local structure '+viewport.width+'x'+viewport.height,async({page})=>{
  await page.setViewportSize(viewport);const failures:string[]=[];const external:string[]=[]
  page.on('pageerror',e=>failures.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/'))external.push(r.url())})
  await page.goto('/');await expect(page.locator('#hero-story')).toBeVisible()
  expect(await page.locator('main > section').evaluateAll(xs=>xs.map(x=>x.id))).toEqual(['hero-story','hold','spend','why','how','partners','join'])
  await expect(page.locator('.mask-phone')).toHaveCount(6);await expect(page.locator('.why-block')).toHaveCount(4);await expect(page.locator('.how-card')).toHaveCount(7);await expect(page.locator('.partner')).toHaveCount(6)
  await expect(page.locator('button:disabled')).toHaveCount(2);await expect(page.locator('footer h4')).toHaveCount(4)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy()
  expect(failures).toEqual([]);expect(external).toEqual([])
 })
}
test('legal index and explicit unrecovered routes',async({page})=>{await page.goto('/legal');await expect(page.locator('.legal-section')).toHaveCount(2);await expect(page.locator('.legal-item')).toHaveCount(8);await page.locator('.legal-item a').first().click();await expect(page.getByRole('heading',{name:'Content not recovered'})).toBeVisible();await page.goto('/blog/what-is-tara');await expect(page.getByRole('heading',{name:'Content not recovered'})).toBeVisible();await page.goto('/not-a-route');await expect(page.getByRole('heading',{name:'Page not recovered'})).toBeVisible()})
