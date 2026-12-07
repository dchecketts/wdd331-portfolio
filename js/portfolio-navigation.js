/* A two-page, full-navigation fallback for browsers without @view-transition.
   Load in <head> without defer so the incoming state is set before first paint. */
(() => {
    let supportsNavigation = false;
    try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('@view-transition { navigation: auto; }');
        supportsNavigation = sheet.cssRules[0]?.navigation === 'auto';
    } catch {
        // Older browsers may not support constructable stylesheets either.
    }
    if (supportsNavigation || typeof Element.prototype.animate !== 'function') return;

    // Resolve against this script so project subdirectories on GitHub Pages work.
    const site = new URL('../', document.currentScript.src);
    const page = (url) => {
        if (url.origin !== site.origin) return null;
        const path = url.pathname.replace(/index\.html$/, '');
        if (path === site.pathname) return 'home';
        if (path === `${site.pathname}unit-6/view-transition/`) return 'lab';
        return null;
    };
    const currentPage = page(new URL(location.href));
    if (!currentPage) return;

    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const storageKey = 'portfolio-navigation-pending';
    let leaving = false;
    let animation = null;
    let navigationSequence = 0;
    root.setAttribute('data-navigation-fallback', '');

    function enterPage() {
        // Consume the marker once; reloads and unrelated visits stay still.
        try {
            const pending = JSON.parse(sessionStorage.getItem(storageKey));
            sessionStorage.removeItem(storageKey);
            if (pending && pending.to === location.href &&
                pending.from !== currentPage && ['home', 'lab'].includes(pending.from) &&
                Date.now() - pending.time >= 0 && Date.now() - pending.time < 15000 &&
                !motion.matches) {
                root.setAttribute('data-navigation-enter', currentPage === 'lab' ? 'forward' : 'back');
            }
        } catch {
            // Blocked storage still allows the exit slide and normal navigation.
        }
    }

    function resetPage() {
        navigationSequence++;
        animation?.cancel();
        animation = null;
        leaving = false;
        root.removeAttribute('data-navigation-enter');
    }

    enterPage();
    document.addEventListener('animationend', (event) => {
        if (event.target === document.body &&
            event.animationName.startsWith('portfolio-fallback-enter-')) {
            root.removeAttribute('data-navigation-enter');
        }
    });

    document.addEventListener('click', async (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey || motion.matches) return;
        const link = event.target.closest?.('a[href]');
        if (!link || link.hasAttribute('download') ||
            (link.target && link.target.toLowerCase() !== '_self')) return;
        const destination = new URL(link.href, location.href);
        const destinationPage = page(destination);
        if (!destinationPage || destinationPage === currentPage) return;

        event.preventDefault();
        if (leaving) return;
        leaving = true;
        const sequence = ++navigationSequence;
        root.removeAttribute('data-navigation-enter');
        let timeout;
        try {
            animation = document.body.animate([
                { transform: 'translateX(0)' },
                { transform: `translateX(${destinationPage === 'lab' ? '-100vw' : '100vw'})` }
            ], { duration: 225, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
            // Navigation must still happen if an animation stalls or is canceled.
            await Promise.race([
                animation.finished,
                new Promise((resolve) => { timeout = setTimeout(resolve, 450); })
            ]);
        } catch {
            // A failed animation is cosmetic; follow the original link.
        } finally {
            clearTimeout(timeout);
        }
        // A history navigation during the slide supersedes the intercepted link.
        if (sequence !== navigationSequence) return;
        try {
            sessionStorage.setItem(storageKey, JSON.stringify({
                from: currentPage, to: destination.href, time: Date.now()
            }));
        } catch {
            // Storage is optional, never a requirement for following a link.
        }
        location.assign(destination.href);
    });

    // A cached page must never return with the exit transform still applied.
    window.addEventListener('pagehide', resetPage);
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            resetPage();
            enterPage();
        }
    });
    motion.addEventListener('change', () => {
        if (motion.matches) {
            animation?.cancel();
            root.removeAttribute('data-navigation-enter');
        }
    });
})();
