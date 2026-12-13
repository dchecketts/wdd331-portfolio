let connected: string = "Typescript file compiled and connected to page";
console.log(connected);

const mobileMenuButton = document.getElementById("mobile-menu-button");
const mobileMenu = document.getElementById("menu-drawer");

const themeMenu = document.querySelector<HTMLElement>("#floating-theme");
const themeToggle = themeMenu?.querySelector("button");
const themeOptions = themeMenu?.querySelector("fieldset");
interface Window {
    createSpriteMorphIcon: (button: HTMLElement, initialId: string, size?: number) => (id: string) => void;
}
function selectedThemeSymbol() {
    const mode = document.querySelector<HTMLInputElement>('input[name="theme-preference"]:checked')?.value;
    return mode === "light" ? "light-mode-icon" : mode === "dark" ? "dark-mode-icon" : "settings-icon";
}
const morphThemeIcon = themeToggle ? window.createSpriteMorphIcon(themeToggle, selectedThemeSymbol(), 24) : null;
document.addEventListener("DOMContentLoaded", () => morphThemeIcon?.(selectedThemeSymbol()));
function setThemeMenuOpen(isOpen: boolean) {
    themeMenu?.classList.toggle("is-open", isOpen);
    themeToggle?.setAttribute("aria-expanded", String(isOpen));
    if (themeOptions) themeOptions.inert = !isOpen;
}
themeToggle?.addEventListener("click", () => {
    setThemeMenuOpen(!themeMenu?.classList.contains("is-open"));
});
themeMenu?.addEventListener("change", () => {
    morphThemeIcon?.(selectedThemeSymbol());
    setThemeMenuOpen(false);
    themeToggle?.focus();
});
document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !themeMenu?.contains(event.target)) {
        setThemeMenuOpen(false);
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && themeMenu?.classList.contains("is-open")) {
        setThemeMenuOpen(false);
        themeToggle?.focus();
        event.preventDefault();
    }
});

const portfolioDisclaimer = document.getElementById("portfolio-disclaimer");
const disclaimerStorageKey = "reimagined-home-disclaimer-dismissed";
try {
    if (portfolioDisclaimer && localStorage.getItem(disclaimerStorageKey) === "true") {
        portfolioDisclaimer.hidden = true;
    }
} catch {
    // The disclaimer stays available when browser storage is blocked.
}
document.getElementById("close-portfolio-disclaimer")?.addEventListener("click", async () => {
    if (!portfolioDisclaimer || portfolioDisclaimer.inert) return;
    try {
        localStorage.setItem(disclaimerStorageKey, "true");
    } catch {
        // Dismissal still works for this visit without storage.
    }
    if (portfolioDisclaimer.contains(document.activeElement)) {
        document.getElementById("logo")?.focus({ preventScroll: true });
    }
    portfolioDisclaimer.inert = true;
    const style = getComputedStyle(portfolioDisclaimer);
    const animation = portfolioDisclaimer.animate([
        {
            height: `${portfolioDisclaimer.getBoundingClientRect().height}px`,
            opacity: 1,
            paddingTop: style.paddingTop,
            paddingBottom: style.paddingBottom,
            borderTopWidth: style.borderTopWidth,
        },
        { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", borderTopWidth: "0px" },
    ], {
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
        fill: "forwards",
    });
    await animation.finished.catch(() => {});
    portfolioDisclaimer.hidden = true;
    animation.cancel();
});

type Dropdown = { button: HTMLButtonElement; content: HTMLElement };
const scrollResetRequests = new WeakMap<HTMLElement, object>();

function positionDesktopDropdown(dropdown: Dropdown) {
    const panel = dropdown.content;
    // The desktop heading contains both the title link and its SVG toggle.
    const trigger = (dropdown.button.parentElement ?? dropdown.button).getBoundingClientRect();
    const parent = panel.offsetParent?.getBoundingClientRect();
    const width = panel.getBoundingClientRect().width;
    const center = trigger.left + trigger.width / 2;
    const left = Math.max(16, Math.min(center - width / 2, document.documentElement.clientWidth - width - 16));
    panel.style.setProperty("--bubble-left", `${left - (parent?.left ?? 0)}px`);
    panel.style.setProperty("--bubble-pointer", `${center - left}px`);
}

function setDropdownExpanded(dropdown: Dropdown, isExpanded: boolean) {
    // Invalidate any reset waiting on an earlier close, including a rapid reopen.
    const resetRequest = {};
    scrollResetRequests.set(dropdown.content, resetRequest);
    if (isExpanded && dropdown.content.classList.contains("desktop-dropdown")) {
        positionDesktopDropdown(dropdown);
    }
    dropdown.button.setAttribute("aria-expanded", String(isExpanded));
    dropdown.content.classList.toggle("is-open", isExpanded);
    dropdown.content.inert = !isExpanded;
    dropdown.content.setAttribute("aria-hidden", String(!isExpanded));
    if (!isExpanded) {
        // No transitions are returned when reduced motion disables the animation.
        const closingAnimations = dropdown.content.getAnimations();
        Promise.all(closingAnimations.map((animation) => animation.finished.catch(() => {}))).then(() => {
            if (scrollResetRequests.get(dropdown.content) !== resetRequest ||
                dropdown.content.classList.contains("is-open")) return;
            const scrollContainer = dropdown.content.querySelector<HTMLElement>(".dropdown-inner");
            if (scrollContainer) scrollContainer.scrollTop = 0;
        });
    }
}

// Native buttons support Enter and Space; only one section can be expanded.
function setupDropdowns(menu: HTMLElement | null): Dropdown[] {
    const dropdowns: Dropdown[] = [];
    menu?.querySelectorAll<HTMLButtonElement>(".dropdown-summary").forEach((button) => {
        const contentId = button.getAttribute("aria-controls");
        const content = contentId ? document.getElementById(contentId) : null;
        if (!content) return;

        const dropdown = { button, content };
        dropdowns.push(dropdown);
        setDropdownExpanded(dropdown, false);
        button.addEventListener("click", () => {
            const shouldOpen = button.getAttribute("aria-expanded") !== "true";
            dropdowns.forEach((section) => {
                setDropdownExpanded(section, section === dropdown && shouldOpen);
            });
        });
    });
    return dropdowns;
}

const dropdowns = setupDropdowns(mobileMenu);
const desktopMenu = document.getElementById("wide-menu");
const desktopDropdowns = setupDropdowns(desktopMenu);
const desktopSearchButton = document.getElementById("desktop-search-button");
const desktopSearchPanel = document.getElementById("desktop-search-panel");
const desktopSearchInput = document.getElementById("desktop-search-input") as HTMLInputElement | null;

function toggleDesktopSearch(isOpen: boolean) {
    if (desktopSearchPanel) {
        desktopSearchPanel.inert = !isOpen;
        desktopSearchPanel.setAttribute("aria-hidden", String(!isOpen));
        desktopSearchPanel.parentElement?.classList.toggle("is-open", isOpen);
    }
    desktopSearchButton?.setAttribute("aria-expanded", String(isOpen));
    desktopSearchButton?.setAttribute("aria-label", isOpen ? "Search" : "Open search");
    if (isOpen) {
        desktopDropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
        desktopSearchInput?.focus();
    }
}

desktopSearchButton?.addEventListener("click", () => {
    if (desktopSearchButton.getAttribute("aria-expanded") === "true") {
        if (desktopSearchPanel instanceof HTMLFormElement) {
            desktopSearchPanel.requestSubmit();
        }
    } else {
        toggleDesktopSearch(true);
    }
});

window.addEventListener("resize", () => {
    desktopDropdowns.forEach((dropdown) => {
        if (dropdown.button.getAttribute("aria-expanded") === "true") positionDesktopDropdown(dropdown);
    });
});

let desktopCloseTimer: ReturnType<typeof setTimeout> | undefined;

function cancelDesktopClose() {
    clearTimeout(desktopCloseTimer);
}

desktopDropdowns.forEach((dropdown) => {
    const item = dropdown.button.closest("li");
    item?.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        cancelDesktopClose();
        desktopDropdowns.forEach((section) => setDropdownExpanded(section, section === dropdown));
    });
    item?.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "touch") return;
        // Allow the pointer to cross the small gap into the dropdown panel.
        cancelDesktopClose();
        desktopCloseTimer = setTimeout(() => setDropdownExpanded(dropdown, false), 150);
    });
});

document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !desktopMenu?.contains(event.target)) {
        desktopDropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
        toggleDesktopSearch(false);
    }
});

function toggleMenu(isOpen: boolean) {
    if (!isOpen) {
        dropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
    }
    mobileMenu?.classList.toggle("is-open", isOpen);
    if (mobileMenu) mobileMenu.inert = !isOpen;
    mobileMenuButton?.setAttribute("aria-expanded", String(isOpen));
    mobileMenuButton?.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    // Lock only the viewport; locking body changes the sticky header's scroll container.
    document.documentElement.classList.toggle("mobile-menu-open", isOpen);
}

mobileMenuButton?.addEventListener("click", () => {
    toggleMenu(mobileMenuButton.getAttribute("aria-expanded") !== "true");
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        if (desktopSearchButton?.getAttribute("aria-expanded") === "true") {
            toggleDesktopSearch(false);
            desktopSearchButton.focus();
        }
        const openDropdown = desktopDropdowns.find((dropdown) => dropdown.button.getAttribute("aria-expanded") === "true");
        if (openDropdown) {
            setDropdownExpanded(openDropdown, false);
            openDropdown.button.focus();
        }
    }
    if (event.key === "Escape" && mobileMenuButton?.getAttribute("aria-expanded") === "true") {
        toggleMenu(false);
        mobileMenuButton?.focus();
    }
});

// Release the scroll lock if the viewport switches to the desktop layout.
window.matchMedia("(min-width: 48rem)").addEventListener("change", (event) => {
    toggleDesktopSearch(false);
    desktopDropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
    if (event.matches) toggleMenu(false);
});
