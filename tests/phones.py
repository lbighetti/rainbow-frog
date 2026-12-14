# load each stage on the two phones the game is played on, in landscape, and screenshot it
import asyncio, sys, base64
from playwright.async_api import async_playwright
PHONES = ['iPhone 11 landscape', 'iPhone 16e landscape']
STAGES = sys.argv[1:] or ['1-1', '2-1', '2-3', '2-4']
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(channel='chrome')
        for ph in PHONES:
            d = p.devices[ph]
            ctx = await br.new_context(**{k: v for k, v in d.items() if k != 'default_browser_type'})
            for st in STAGES:
                pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                cdp = await ctx.new_cdp_session(pg)  # the emulator says the phone is upright unless told it's sideways
                v = d['viewport']; await cdp.send('Emulation.setDeviceMetricsOverride', {'width': v['width'], 'height': v['height'], 'deviceScaleFactor': d['device_scale_factor'], 'mobile': True, 'screenOrientation': {'type': 'landscapePrimary', 'angle': 90}})
                await pg.goto(f'http://localhost:8000/?stage={st}&nopick&debug')
                await pg.wait_for_function("() => window.scene", timeout=90000); await pg.wait_for_timeout(2500)

                name = f"ph_{ph.split()[1]}_{st}.png"; shot = await cdp.send('Page.captureScreenshot', {'format': 'png'}); open(name, 'wb').write(base64.b64decode(shot['data']))  # pg.screenshot() would reset the phone to upright
                print(ph, st, d['viewport'], 'errors', errs, name); await pg.close()
            await ctx.close()
        await br.close()
asyncio.run(main())
