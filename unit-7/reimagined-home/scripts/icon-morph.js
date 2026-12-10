"use strict";

// Sample the sprite contours once, then interpolate their geometry on each frame.
(() => {
    const namespace = "http://www.w3.org/2000/svg";
    const samples = 96;
    const cache = new Map();
    const measurement = document.createElementNS(namespace, "svg");
    measurement.setAttribute("aria-hidden", "true");
    measurement.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";
    document.body.appendChild(measurement);

    const center = (points) => points.reduce((sum, point) => [sum[0] + point[0] / samples, sum[1] + point[1] / samples], [0, 0]);
    const area = (points) => points.reduce((sum, point, index) => {
        const next = points[(index + 1) % samples];
        return sum + point[0] * next[1] - next[0] * point[1];
    }, 0) / 2;
    const distance = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

    function glyphPath(original) {
        const contours = [];
        let origin = [0, 0];
        // These sprites close every contour before starting the next move.
        for (const part of original.match(/[Mm][^Mm]*/g) ?? []) {
            const move = part.match(/^([Mm])\s*(-?\d*\.?\d+)[,\s]*(-?\d*\.?\d+)/);
            const x = Number(move[2]) + (move[1] === "m" ? origin[0] : 0);
            const y = Number(move[3]) + (move[1] === "m" ? origin[1] : 0);
            origin = [x, y];
            const path = document.createElementNS(namespace, "path");
            path.setAttribute("d", `M${x},${y}${part.slice(move[0].length)}`);
            measurement.appendChild(path);
            const length = path.getTotalLength();
            if (length > 0.01) {
                const points = Array.from({ length: samples }, (_, index) => {
                    const point = path.getPointAtLength(length * index / samples);
                    return [point.x, point.y];
                });
                const signedArea = area(points);
                if (Math.abs(signedArea) > 0.01) contours.push({ points, area: signedArea, center: center(points) });
            }
            path.remove();
        }
        return { original, contours };
    }

    function glyph(id) {
        return glyphPath(Array.from(document.getElementById(id).querySelectorAll("path"))
            .map((path) => path.getAttribute("d")).join(" "));
    }

    function aligned(source, target) {
        let bestOffset = 0;
        let bestDistance = Infinity;
        for (let offset = 0; offset < samples; offset++) {
            const score = source.reduce((sum, point, index) => sum + distance(point, target[(index + offset) % samples]), 0);
            if (score < bestDistance) {
                bestDistance = score;
                bestOffset = offset;
            }
        }
        return target.map((_, index) => target[(index + bestOffset) % samples]);
    }

    function geometry(fromId, toId, currentPath = null) {
        const key = `${fromId}:${toId}`;
        if (!currentPath && cache.has(key)) return cache.get(key);
        const from = currentPath ? glyphPath(currentPath) : glyph(fromId);
        const to = glyph(toId);
        const unused = new Set(to.contours);
        const collapse = (contour) => Array.from({ length: samples }, () => contour.center);
        const pairs = from.contours.slice().sort((a, b) => Math.abs(b.area) - Math.abs(a.area)).map((contour) => {
            const match = Array.from(unused)
                .filter((candidate) => Math.sign(candidate.area) === Math.sign(contour.area))
                .sort((a, b) => distance(contour.center, a.center) - distance(contour.center, b.center))[0];
            if (!match) return [contour.points, collapse(contour)];
            unused.delete(match);
            return [contour.points, aligned(contour.points, match.points)];
        });
        unused.forEach((contour) => pairs.push([collapse(contour), contour.points]));
        const result = { from: from.original, to: to.original, pairs };
        if (!currentPath) cache.set(key, result);
        return result;
    }

    window.createSpriteMorphIcon = (button, initialId, size = 20) => {
        let currentId = initialId;
        let targetId = initialId;
        let shape = { from: glyph(initialId).original };
        const svg = document.createElementNS(namespace, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", String(size));
        svg.setAttribute("height", String(size));
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        svg.setAttribute("data-morph-icon", "");
        const path = document.createElementNS(namespace, "path");
        path.setAttribute("fill", "currentColor");
        path.setAttribute("d", shape.from);
        svg.appendChild(path);
        button.querySelectorAll("svg").forEach((icon) => icon.remove());
        button.appendChild(svg);
        let progress = 0;
        let animating = false;
        let frame;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const render = () => {
            if (progress === 0 || progress === 1) {
                // Use the exact original artwork at either endpoint.
                path.setAttribute("d", progress === 0 ? shape.from : shape.to);
                return;
            }
            path.setAttribute("d", shape.pairs.map(([from, to]) => from.map((point, index) => {
                const x = point[0] + (to[index][0] - point[0]) * progress;
                const y = point[1] + (to[index][1] - point[1]) * progress;
                return `${index ? "L" : "M"}${x.toFixed(3)},${y.toFixed(3)}`;
            }).join("") + "Z").join(""));
        };
        return (nextId) => {
            if (nextId === targetId) return;
            cancelAnimationFrame(frame);
            // Capture an interrupted morph so a third mode continues from that shape.
            shape = geometry(currentId, nextId, animating ? path.getAttribute("d") : null);
            targetId = nextId;
            progress = 0;
            if (motion.matches) {
                progress = 1;
                currentId = targetId;
                animating = false;
                render();
                return;
            }
            animating = true;
            let started;
            const animate = (time) => {
                started ??= time;
                const elapsed = Math.min(1, (time - started) / 280);
                progress = motion.matches ? 1 : elapsed * elapsed * (3 - 2 * elapsed);
                render();
                if (progress < 1) {
                    frame = requestAnimationFrame(animate);
                } else {
                    currentId = targetId;
                    animating = false;
                }
            };
            frame = requestAnimationFrame(animate);
        };
    };

    window.createSpriteMorph = (button, fromId, toId) => {
        const setIcon = window.createSpriteMorphIcon(button, fromId);
        return (secondState) => setIcon(secondState ? toId : fromId);
    };
})();
