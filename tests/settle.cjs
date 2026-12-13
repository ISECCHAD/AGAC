// Before an accessibility scan: scroll through the page so every scroll-triggered
// reveal has fired, return to the top, then wait for running CSS transitions and
// animations to finish (axe measures contrast on the colours at that instant).
module.exports = async function settle(page) {
  await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += Math.round(innerHeight * 0.7)) { window.scrollTo({ top: y, behavior: 'instant' }); await wait(40); }
    window.scrollTo({ top: 0, behavior: 'instant' }); await wait(60);
    // Infinite animations (the caret blink) never finish: only wait for finite ones.
    const finite = document.getAnimations().filter((a) => { const t = a.effect && a.effect.getComputedTiming(); return t && t.endTime !== Infinity; });
    await Promise.race([Promise.all(finite.map((a) => a.finished.catch(() => {}))), wait(3000)]);
  });
};
