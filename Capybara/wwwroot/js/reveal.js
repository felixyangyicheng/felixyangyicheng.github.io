// Apple-style scroll reveal: elements with .cdl-reveal fade/rise into view.
// The hidden initial state is applied ONLY after init() adds the cdl-reveal-on
// class to <html>, so content stays visible if JS never runs (prerendered HTML,
// older browsers, script blocked).
export function initReveal() {
    const root = document.documentElement;
    if (root.classList.contains('cdl-reveal-on')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.classList.add('cdl-reveal-on');
    const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (e.isIntersecting) {
                e.target.classList.add('cdl-revealed');
                io.unobserve(e.target);
            }
        }
    }, { threshold: 0.12 });
    document.querySelectorAll('.cdl-reveal').forEach(el => io.observe(el));
}
