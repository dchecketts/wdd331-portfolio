"use strict";
let connected = "Typescript file compiled and connected to page";
console.log(connected);
const mobileMenuButton = document.getElementById("mobile-menu-button");
const mobileMenu = document.getElementById("menu-drawer");
const scrollResetRequests = new WeakMap();
function positionDesktopDropdown(dropdown) {
    var _a;
    var _b, _c;
    const panel = dropdown.content;
    // The desktop heading contains both the title link and its SVG toggle.
    const trigger = ((_b = dropdown.button.parentElement) !== null && _b !== void 0 ? _b : dropdown.button).getBoundingClientRect();
    const parent = (_a = panel.offsetParent) === null || _a === void 0 ? void 0 : _a.getBoundingClientRect();
    const width = panel.getBoundingClientRect().width;
    const center = trigger.left + trigger.width / 2;
    const left = Math.max(16, Math.min(center - width / 2, document.documentElement.clientWidth - width - 16));
    panel.style.setProperty("--bubble-left", `${left - ((_c = parent === null || parent === void 0 ? void 0 : parent.left) !== null && _c !== void 0 ? _c : 0)}px`);
    panel.style.setProperty("--bubble-pointer", `${center - left}px`);
}
function setDropdownExpanded(dropdown, isExpanded) {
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
        Promise.all(closingAnimations.map((animation) => animation.finished.catch(() => { }))).then(() => {
            if (scrollResetRequests.get(dropdown.content) !== resetRequest ||
                dropdown.content.classList.contains("is-open"))
                return;
            const scrollContainer = dropdown.content.querySelector(".dropdown-inner");
            if (scrollContainer)
                scrollContainer.scrollTop = 0;
        });
    }
}
// Native buttons support Enter and Space; only one section can be expanded.
function setupDropdowns(menu) {
    const dropdowns = [];
    menu === null || menu === void 0 ? void 0 : menu.querySelectorAll(".dropdown-summary").forEach((button) => {
        const contentId = button.getAttribute("aria-controls");
        const content = contentId ? document.getElementById(contentId) : null;
        if (!content)
            return;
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
const desktopSearchInput = document.getElementById("desktop-search-input");
function toggleDesktopSearch(isOpen) {
    var _a;
    if (desktopSearchPanel) {
        desktopSearchPanel.inert = !isOpen;
        desktopSearchPanel.setAttribute("aria-hidden", String(!isOpen));
        (_a = desktopSearchPanel.parentElement) === null || _a === void 0 ? void 0 : _a.classList.toggle("is-open", isOpen);
    }
    desktopSearchButton === null || desktopSearchButton === void 0 ? void 0 : desktopSearchButton.setAttribute("aria-expanded", String(isOpen));
    desktopSearchButton === null || desktopSearchButton === void 0 ? void 0 : desktopSearchButton.setAttribute("aria-label", isOpen ? "Close search" : "Open search");
    if (isOpen) {
        desktopDropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
        desktopSearchInput === null || desktopSearchInput === void 0 ? void 0 : desktopSearchInput.focus();
    }
}
desktopSearchButton === null || desktopSearchButton === void 0 ? void 0 : desktopSearchButton.addEventListener("click", () => {
    toggleDesktopSearch(desktopSearchButton.getAttribute("aria-expanded") !== "true");
});
window.addEventListener("resize", () => {
    desktopDropdowns.forEach((dropdown) => {
        if (dropdown.button.getAttribute("aria-expanded") === "true")
            positionDesktopDropdown(dropdown);
    });
});
let desktopCloseTimer;
function cancelDesktopClose() {
    clearTimeout(desktopCloseTimer);
}
desktopDropdowns.forEach((dropdown) => {
    const item = dropdown.button.closest("li");
    item === null || item === void 0 ? void 0 : item.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch")
            return;
        cancelDesktopClose();
        desktopDropdowns.forEach((section) => setDropdownExpanded(section, section === dropdown));
    });
    item === null || item === void 0 ? void 0 : item.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "touch")
            return;
        // Allow the pointer to cross the small gap into the dropdown panel.
        cancelDesktopClose();
        desktopCloseTimer = setTimeout(() => setDropdownExpanded(dropdown, false), 150);
    });
});
document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !(desktopMenu === null || desktopMenu === void 0 ? void 0 : desktopMenu.contains(event.target))) {
        desktopDropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
        toggleDesktopSearch(false);
    }
});
function toggleMenu(isOpen) {
    if (!isOpen) {
        dropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
    }
    mobileMenu === null || mobileMenu === void 0 ? void 0 : mobileMenu.classList.toggle("translate-x-full", !isOpen);
    mobileMenu === null || mobileMenu === void 0 ? void 0 : mobileMenu.classList.toggle("translate-x-0", isOpen);
    if (mobileMenu)
        mobileMenu.inert = !isOpen;
    mobileMenuButton === null || mobileMenuButton === void 0 ? void 0 : mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
    mobileMenuButton === null || mobileMenuButton === void 0 ? void 0 : mobileMenuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    // Lock only the viewport; locking body changes the sticky header's scroll container.
    document.documentElement.classList.toggle("overflow-hidden", isOpen);
}
mobileMenuButton === null || mobileMenuButton === void 0 ? void 0 : mobileMenuButton.addEventListener("click", () => {
    toggleMenu(mobileMenuButton.getAttribute("aria-expanded") !== "true");
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        if ((desktopSearchButton === null || desktopSearchButton === void 0 ? void 0 : desktopSearchButton.getAttribute("aria-expanded")) === "true") {
            toggleDesktopSearch(false);
            desktopSearchButton.focus();
        }
        const openDropdown = desktopDropdowns.find((dropdown) => dropdown.button.getAttribute("aria-expanded") === "true");
        if (openDropdown) {
            setDropdownExpanded(openDropdown, false);
            openDropdown.button.focus();
        }
    }
    if (event.key === "Escape" && (mobileMenuButton === null || mobileMenuButton === void 0 ? void 0 : mobileMenuButton.getAttribute("aria-expanded")) === "true") {
        toggleMenu(false);
        mobileMenuButton === null || mobileMenuButton === void 0 ? void 0 : mobileMenuButton.focus();
    }
});
// Release the scroll lock if the viewport switches to the desktop layout.
window.matchMedia("(min-width: 48rem)").addEventListener("change", (event) => {
    toggleDesktopSearch(false);
    desktopDropdowns.forEach((dropdown) => setDropdownExpanded(dropdown, false));
    if (event.matches)
        toggleMenu(false);
});
