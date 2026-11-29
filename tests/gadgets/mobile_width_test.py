"""Live mobile-width regression: python3 tests/gadgets/mobile_width_test.py.

Screenshots and the per-page numeric report stay outside the checkout.
"""
import asyncio
import json
from pathlib import Path
import unittest

from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


BASE_URL = "http://localhost:8080"
OUTPUT = Path("/tmp/browser/mobile-overflow")
CATEGORIES = ["phones", "laptops", "power-banks", "accessories"]
PAGES = [
    "/", "/gadgets", "/gadgets/buy-verified", "/gadgets/how-we-check",
    "/gadgets/phones/iphone", "/gadgets/phones/iphone/iphone-13",
    "/tech-store", "/business", "/services", "/side-hustles", "/talent",
    "/talent/leaderboard", "/leaderboard", "/hire", "/business-partnerships",
    "/careers", "/outcomes",
] + [f"/gadgets/{category}" for category in CATEGORIES]


class MobileWidthTest(unittest.IsolatedAsyncioTestCase):
    async def test_pages_never_exceed_360_or_375_pixels(self):
        OUTPUT.mkdir(parents=True, exist_ok=True)
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            discovery = await browser.new_page(viewport={"width": 375, "height": 812})
            paths = set(PAGES)
            for path in ["/services", "/side-hustles"] + [f"/gadgets/{c}" for c in CATEGORIES]:
                await discovery.goto(BASE_URL + path, wait_until="networkidle")
                hrefs = await discovery.locator("a[href]").evaluate_all(
                    "els => els.map(el => new URL(el.href).pathname)"
                )
                paths.update(href for href in hrefs if (
                    (href.startswith("/services/") or href.startswith("/side-hustles/"))
                    and href.count("/") == 2
                ) or (href.startswith("/gadgets/") and href.count("/") >= 3))
            await discovery.close()
            results = []

            async def check_width(width):
                page = await browser.new_page(viewport={"width": width, "height": 812})
                signed_context = await signed_in_context(browser, viewport={"width": width, "height": 812})
                signed_page = await signed_context.new_page()
                for path in sorted(paths):
                    current = signed_page if path in ["/leaderboard", "/talent/leaderboard"] else page
                    await current.goto(BASE_URL + path, wait_until="networkidle")
                    await current.locator("main").first.wait_for()
                    if current == signed_page:
                        await current.get_by_role("heading", name="Talents getting paid", exact=True).wait_for()
                    measured = await current.evaluate("""() => ({
                      viewport: innerWidth,
                      scrollWidth: document.documentElement.scrollWidth,
                      bodyWidth: document.body.scrollWidth,
                      wrappers: [...document.querySelectorAll('.overflow-auto,.overflow-x-auto')]
                        .map(el => ({position: getComputedStyle(el).position,
                          clientWidth: el.clientWidth, scrollWidth: el.scrollWidth}))
                    })""")
                    results.append({"path": path, **measured})
                    with self.subTest(path=path, width=width):
                        self.assertEqual(measured["scrollWidth"], width)
                        self.assertEqual(measured["bodyWidth"], width)
                        for wrapper in measured["wrappers"]:
                            self.assertNotEqual(wrapper["position"], "static")
                    if path == "/gadgets/phones/iphone/iphone-13":
                        wrapper = page.get_by_label("iPhone 13 prices", exact=True)
                        await wrapper.evaluate("el => { el.scrollLeft = el.scrollWidth; }")
                        self.assertGreater(await wrapper.evaluate("el => el.scrollLeft"), 0)
                        await wrapper.scroll_into_view_if_needed()
                        await page.screenshot(path=str(OUTPUT / f"model-{width}.png"))
                    if path == "/talent":
                        board = page.get_by_role("heading", name="Talents getting paid", exact=True)
                        if await board.count():
                            await board.scroll_into_view_if_needed()
                        await page.screenshot(path=str(OUTPUT / f"talent-{width}.png"))
                await page.close()
                await signed_context.close()

            try:
                await asyncio.gather(check_width(360), check_width(375))
            finally:
                results.sort(key=lambda row: (row["path"], row["viewport"]))
                (OUTPUT / "measurements.json").write_text(json.dumps(results, indent=2))
                print(f"Measured {len(paths)} pages at both widths ({len(results)} checks).")
                for row in results:
                    print(f"{row['path']}: viewport={row['viewport']} scrollWidth={row['scrollWidth']}")
                await browser.close()


if __name__ == "__main__":
    unittest.main()