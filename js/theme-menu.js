/**
 * Add <div id="theme-menu"></div> and load this classic script once per page.
 * Asset URLs resolve relative to this file, including on nested pages.
 */
(() => {
    const scriptUrl = document.currentScript.src;
    const assetUrl = (path) => new URL(path, scriptUrl).href;

    // Include the shared tokens so the component also works without main.css.
    for (const path of [
        '../css/tokens/colors.css',
        '../css/tokens/variables.css',
        '../css/components/theme-toggle.css',
        '../css/components/icons.css',
    ]) {
        const href = assetUrl(path);
        if (!Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
            .some((link) => link.href === href)) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            document.head.appendChild(link);
        }
    }

    const preferencesUrl = assetUrl('./theme-preference.js');
    if (!Array.from(document.scripts).some((script) => script.src === preferencesUrl)) {
        const script = document.createElement('script');
        script.src = preferencesUrl;
        script.async = false;
        document.head.appendChild(script);
    }

    const mount = () => {
        const host = document.getElementById('theme-menu');
        if (!host || host.querySelector('details.theme-menu')) return;

        const themes = [
            { value: 'light', label: 'Light', symbol: 'icon-light-mode' },
            { value: 'system', label: 'System default', symbol: 'icon-settings' },
            { value: 'dark', label: 'Dark', symbol: 'icon-dark-mode' },
        ];
        const icon = (theme, summary = false) => `
            <svg class="icon" ${summary ? `data-theme-icon="${theme.value}"` : ''}
                 width="24" height="24" aria-hidden="true" focusable="false">
                <use href="${assetUrl('../sprites.svg')}#${theme.symbol}"></use>
            </svg>`;

        host.innerHTML = `
            <details class="theme-menu">
                <summary class="theme-control">
                    ${themes.map((theme) => icon(theme, true)).join('')}
                    <span class="visually-hidden">Color scheme</span>
                </summary>
                <div class="theme-extra" role="group" aria-label="Choose color scheme">
                    ${themes.map((theme) => `
                        <label class="theme-control theme-pick" data-theme-pick="${theme.value}">
                            <input name="theme-preference" type="radio" value="${theme.value}">
                            ${icon(theme)}
                            <span class="visually-hidden">${theme.label}</span>
                        </label>`).join('')}
                </div>
            </details>`;

        let selected = document.querySelector('input[name="theme-preference"]:checked')?.value;
        if (!selected) {
            try {
                selected = localStorage.getItem('theme-preference');
            } catch {
                // Storage may be disabled; default to the system preference.
            }
        }
        const value = themes.some((theme) => theme.value === selected) ? selected : 'system';
        host.querySelector(`input[value="${value}"]`).checked = true;

        const menu = host.querySelector('details.theme-menu');
        const summary = menu.querySelector('summary');
        const close = (restoreFocus = false) => {
            menu.open = false;
            if (restoreFocus) summary.focus();
        };

        menu.addEventListener('change', (event) => {
            if (event.target.matches('input[name="theme-preference"]')) {
                close(true);
            }
        });

        document.addEventListener('click', (event) => {
            if (menu.open && !menu.contains(event.target)) close();
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !event.defaultPrevented && menu.open) {
                event.preventDefault();
                close(true);
            }
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount, { once: true });
    } else {
        mount();
    }
})();
