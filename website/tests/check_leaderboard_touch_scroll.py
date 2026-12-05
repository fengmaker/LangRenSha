"""Check column alignment during a native touch swipe on the local leaderboard."""

import argparse

from playwright.sync_api import sync_playwright


def check_swipe(page, session, start_y, reverse=False):
    page.get_by_role('button', name='按积分从高到低排名', exact=True).evaluate("""button => {
        const viewport = document.querySelector('.leaderboard-scroll');
        const header = button.closest('th');
        const value = viewport.querySelector('tbody tr:first-child td:nth-child(3)');
        const start = viewport.scrollLeft;
        const left = element => element.getBoundingClientRect().left;
        window.swipe = { maxGap: 0, samples: 0 };
        // Sample before app scroll handlers can copy the offset to a second table.
        function sample(event) {
            if (event.target !== viewport) return;
            window.swipe.samples++;
            window.swipe.maxGap = Math.max(window.swipe.maxGap, Math.abs(left(header) - left(value)));
        }
        document.addEventListener('scroll', sample, { capture: true, passive: true });
        viewport.addEventListener('scrollend', () => {
            document.removeEventListener('scroll', sample, true);
            window.swipe.distance = viewport.scrollLeft - start;
        }, { once: true });
    }""")
    positions = list(range(325, 55, -20))
    if reverse:
        positions.reverse()
    for i, x in enumerate(positions):
        session.send('Input.dispatchTouchEvent', {
            'type': 'touchMove' if i else 'touchStart', 'touchPoints': [{'x': x, 'y': start_y}],
        })
    session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    page.wait_for_function("'distance' in window.swipe", timeout=5000)
    result = page.evaluate('window.swipe')
    assert result['samples'] > 2 and result['distance'] * (-1 if reverse else 1) > 100, result
    assert result['maxGap'] <= 1, result
    print(result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:3000/leaderboard?season=S23')
    parser.add_argument('--channel', default='msedge')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel)
        page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        page.goto(args.url)
        page.locator('.leaderboard-scroll tbody tr').first.wait_for()
        viewport = page.locator('.leaderboard-scroll')
        viewport.evaluate("el => el.scrollIntoView({block: 'start', behavior: 'instant'})")
        session = page.context.new_cdp_session(page)
        check_swipe(page, session, 210)
        viewport.evaluate("el => el.scrollTop = 320")
        header = viewport.locator('thead').bounding_box()
        assert abs(header['y'] - viewport.bounding_box()['y']) <= 1, header
        check_swipe(page, session, header['y'] + header['height'] / 2, reverse=True)
        browser.close()
