"use strict";
let connected = "Typescript file compiled and connected to page";
console.log(connected);
const mobileMenuButton = document.getElementById("mobile-menu-button");
const mobileMenuIcon = mobileMenuButton?.querySelector("use");
const mobileMenu = document.getElementById("menu-drawer");
function toggleMenu(isOpen) {
    mobileMenu?.classList.toggle("translate-x-full", !isOpen);
    mobileMenu?.classList.toggle("translate-x-0", isOpen);
    if (mobileMenu)
        mobileMenu.inert = !isOpen;
    mobileMenuButton?.setAttribute("aria-expanded", String(isOpen));
    mobileMenuButton?.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    mobileMenuIcon?.setAttribute("href", isOpen ? "#close-icon" : "#menu-icon");
    // Lock only the viewport; locking body changes the sticky header's scroll container.
    document.documentElement.classList.toggle("overflow-hidden", isOpen);
}
mobileMenuButton?.addEventListener("click", () => {
    toggleMenu(mobileMenuButton.getAttribute("aria-expanded") !== "true");
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenuButton?.getAttribute("aria-expanded") === "true") {
        toggleMenu(false);
        mobileMenuButton?.focus();
    }
});
// Release the scroll lock if the viewport switches to the desktop layout.
window.matchMedia("(min-width: 48rem)").addEventListener("change", (event) => {
    if (event.matches)
        toggleMenu(false);
});
