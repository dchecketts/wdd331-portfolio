"use strict";

(() => {
    const template = document.getElementById("video-controls-template");
    if (!(template instanceof HTMLTemplateElement)) return;

    const track = document.getElementById("carousel-content");
    const modal = document.getElementById("video-modal");
    if (!track || !(modal instanceof HTMLDialogElement)) return;
    const originals = Array.from(track.children);
    const before = document.createDocumentFragment();
    const after = document.createDocumentFragment();
    const cloneForLoop = (card) => {
        const clone = card.cloneNode(true);
        // Loop copies are visual only; keyboard and assistive technology users
        // navigate each story once through the original slides.
        clone.inert = true;
        clone.setAttribute("aria-hidden", "true");
        return clone;
    };
    originals.forEach((card) => {
        before.appendChild(cloneForLoop(card));
        after.appendChild(cloneForLoop(card));
    });
    track.prepend(before);
    track.append(after);
    const cards = Array.from(track.children);
    let activeCard = originals[0];
    let initialAutoplayPending = true;
    let carouselInView = false;
    let resumeWhenVisible = false;
    let expandedCard = null;
    let returnSlot = null;
    const desktop = window.matchMedia("(min-width: 48rem)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateModalRatio = () => {
        const video = expandedCard?.querySelector("video");
        if (video?.videoWidth && video.videoHeight) {
            modal.style.setProperty("--video-ratio", String(video.videoWidth / video.videoHeight));
        }
    };
    const resumeVideo = (video, wasPlaying) => {
        if (!wasPlaying) return;
        if (!carouselInView && !expandedCard) {
            resumeWhenVisible = true;
            video.pause();
            return;
        }
        resumeWhenVisible = false;
        video.play().catch(() => {});
    };
    const closeModal = async () => {
        if (document.fullscreenElement === modal) {
            try { await document.exitFullscreen(); } catch { /* Still close the dialog. */ }
        }
        modal.close();
    };
    modal.querySelector(".video-modal-close").addEventListener("click", closeModal);
    modal.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeModal();
    });
    modal.addEventListener("click", (event) => {
        if (event.target === modal) closeModal();
    });
    const restoreExpandedCard = () => {
        if (!expandedCard || !returnSlot) return;
        const card = expandedCard;
        returnSlot.replaceWith(card);
        card.classList.remove("is-expanded");
        expandedCard = null;
        returnSlot = null;
        card.dispatchEvent(new Event("expandedchange"));
        return card;
    };
    const expandCard = (card) => {
        const video = card.querySelector("video");
        const wasPlaying = !video.paused && !video.ended;
        returnSlot = document.createElement("li");
        returnSlot.style.width = `${card.getBoundingClientRect().width}px`;
        returnSlot.style.height = `${card.getBoundingClientRect().height}px`;
        returnSlot.setAttribute("aria-hidden", "true");
        card.replaceWith(returnSlot);
        expandedCard = card;
        updateModalRatio();
        card.classList.add("is-expanded");
        modal.appendChild(card);
        document.documentElement.classList.add("video-modal-open");
        if (!modal.open) modal.showModal();
        card.dispatchEvent(new Event("expandedchange"));
        resumeVideo(video, wasPlaying);
    };
    modal.addEventListener("close", () => {
        const card = expandedCard;
        if (!card) return;
        const video = card.querySelector("video");
        const wasPlaying = !video.paused && !video.ended;
        restoreExpandedCard();
        document.documentElement.classList.remove("video-modal-open");
        card.querySelector("[data-video-fullscreen]").focus({ preventScroll: true });
        resumeVideo(video, wasPlaying);
    });
    const playCard = (card, restart = false) => {
        initialAutoplayPending = false;
        const previous = activeCard.querySelector("video");
        const video = card.querySelector("video");
        // The next story inherits the user's sound choice, including volume.
        if (card !== activeCard) {
            video.muted = previous.muted;
            video.volume = previous.volume;
        }
        cards.forEach((other) => {
            if (other !== card) other.querySelector("video").pause();
        });
        activeCard = card;
        if (restart) video.currentTime = 0;
        resumeVideo(video, true);
    };
    const advanceVideo = (card) => {
        // Do not scroll a focused control out of view while using the keyboard.
        if (card !== activeCard || track.contains(document.activeElement)) return;
        const next = expandedCard
            ? originals[(originals.indexOf(card) + 1) % originals.length]
            : cards[(cards.indexOf(card) + 1) % cards.length];
        if (expandedCard) {
            restoreExpandedCard();
            expandCard(next);
            // Keep the carousel aligned with the story when the popup closes.
            track.scrollLeft = returnSlot.offsetLeft;
        } else {
            track.scrollTo({
                left: next.offsetLeft,
                behavior: reducedMotion.matches ? "instant" : "smooth",
            });
        }
        playCard(next, true);
    };

    cards.forEach((card) => {
        const video = card.querySelector("video");
        if (!video) return;
        card.appendChild(template.content.cloneNode(true));
        const controls = card.querySelector(".video-controls");
        const play = controls.querySelector("[data-video-play]");
        const mute = controls.querySelector("[data-video-mute]");
        const fullscreen = controls.querySelector("[data-video-fullscreen]");
        const remaining = controls.querySelector("[data-video-remaining]");
        controls.setAttribute("aria-label", `${video.getAttribute("aria-label")} controls`);

        const morphPlayback = window.createSpriteMorph(play, "play-icon", "pause-icon");
        const morphVolume = window.createSpriteMorph(mute, "volume-off-icon", "volume-up-icon");
        const morphFullscreen = window.createSpriteMorph(fullscreen, "fullscreen-icon", "fullscreen-exit-icon");
        const labelButton = (button, label) => {
            button.setAttribute("aria-label", label);
            button.title = label;
        };
        const updatePlayback = () => {
            const playing = !video.paused && !video.ended;
            morphPlayback(playing);
            labelButton(play, playing ? "Pause video" : "Play video");
        };
        const updateVolume = () => {
            const muted = video.muted || video.volume === 0;
            morphVolume(!muted);
            labelButton(mute, muted ? "Unmute video" : "Mute video");
        };
        const updateTime = () => {
            if (!Number.isFinite(video.duration)) {
                remaining.textContent = "--:--";
                remaining.setAttribute("aria-label", "Remaining time unavailable");
                return;
            }
            const seconds = Math.max(0, Math.ceil(video.duration - video.currentTime));
            const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
            remaining.textContent = time;
            remaining.setAttribute("aria-label", `${time} remaining`);
        };
        const updateFullscreen = () => {
            const expanded = expandedCard === card || document.fullscreenElement === card ||
                document.fullscreenElement === video || video.webkitDisplayingFullscreen === true;
            morphFullscreen(expanded);
            labelButton(fullscreen, expanded ? "Close expanded video" : "Expand video");
        };

        play.addEventListener("click", async () => {
            if (!video.paused && !video.ended) {
                resumeWhenVisible = false;
                video.pause();
                return;
            }
            try {
                playCard(card);
            } catch {
                // Native controls remain available if custom playback fails.
                video.controls = true;
            }
        });
        mute.addEventListener("click", () => {
            if (video.muted || video.volume === 0) {
                video.muted = false;
                if (video.volume === 0) video.volume = 1;
            } else {
                video.muted = true;
            }
        });
        fullscreen.addEventListener("click", async () => {
            if (expandedCard === card) {
                await closeModal();
                return;
            }
            expandCard(card);
            if (!desktop.matches && modal.requestFullscreen && document.fullscreenEnabled) {
                try { await modal.requestFullscreen(); } catch { /* The viewport-sized dialog is the fallback. */ }
            }
        });

        ["play", "pause", "ended"].forEach((event) => video.addEventListener(event, updatePlayback));
        video.addEventListener("play", () => {
            if (video.paused || video.ended) return;
            initialAutoplayPending = false;
            activeCard = card;
            cards.forEach((other) => {
                if (other !== card) other.querySelector("video").pause();
            });
            // A pending play request may finish after the carousel leaves view.
            if (!carouselInView && !expandedCard) {
                resumeWhenVisible = true;
                video.pause();
            }
        });
        video.addEventListener("ended", () => advanceVideo(card));
        video.addEventListener("volumechange", updateVolume);
        ["loadedmetadata", "durationchange", "timeupdate", "emptied"].forEach((event) => video.addEventListener(event, updateTime));
        video.addEventListener("loadedmetadata", () => {
            if (expandedCard === card) updateModalRatio();
        });
        card.addEventListener("expandedchange", updateFullscreen);
        document.addEventListener("fullscreenchange", updateFullscreen);
        video.addEventListener("webkitbeginfullscreen", updateFullscreen);
        video.addEventListener("webkitendfullscreen", updateFullscreen);
        updatePlayback();
        updateVolume();
        updateTime();
        updateFullscreen();
        // Use the video's intrinsic dimensions, preserving its original aspect ratio.
        video.controls = false;
    });

    const cycleWidth = () => originals[0].offsetLeft;
    const stepWidth = () => cards[1].offsetLeft - cards[0].offsetLeft;
    const normalizeLoop = () => {
        // Leave focused original controls in place until the user tabs away.
        if (expandedCard || originals.some((card) => card.contains(document.activeElement))) return;
        const cycle = cycleWidth();
        if (!cycle) return;
        const left = track.scrollLeft;
        if (left >= cycle && left < cycle * 2) return;
        const normalized = cycle + ((left - cycle) % cycle + cycle) % cycle;
        const shift = Math.round((normalized - left) / stepWidth());
        // Transfer playback to the equivalent card before silently resetting the track.
        cards.forEach((card, index) => {
            if (card.offsetLeft + card.offsetWidth <= left ||
                card.offsetLeft >= left + track.clientWidth) return;
            const target = cards[index + shift];
            if (!target || target === card) return;
            const source = card.querySelector("video");
            const destination = target.querySelector("video");
            const wasPlaying = !source.paused && !source.ended;
            destination.muted = source.muted;
            destination.volume = source.volume;
            if (Number.isFinite(destination.duration)) destination.currentTime = source.currentTime;
            source.pause();
            if (activeCard === card) activeCard = target;
            if (!wasPlaying) destination.pause();
            resumeVideo(destination, wasPlaying);
        });
        track.scrollLeft = normalized;
    };
    track.scrollLeft = cycleWidth();
    let scrollTimer;
    track.addEventListener("scroll", () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(normalizeLoop, 180);
    }, { passive: true });
    track.addEventListener("scrollend", normalizeLoop);
    track.addEventListener("focusout", () => {
        // Wait for the next control to receive focus before deciding to loop.
        setTimeout(normalizeLoop, 0);
    });
    const navigate = (direction) => {
        normalizeLoop();
        const step = stepWidth();
        const index = Math.round(track.scrollLeft / step) + direction;
        const target = cards[(index + cards.length) % cards.length];
        track.scrollTo({
            left: target.offsetLeft,
            behavior: reducedMotion.matches ? "instant" : "smooth",
        });
        playCard(target);
    };
    document.getElementById("carousel-previous")?.addEventListener("click", () => navigate(-1));
    document.getElementById("carousel-next")?.addEventListener("click", () => navigate(1));
    track.addEventListener("keydown", (event) => {
        if (event.target !== track) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            navigate(event.key === "ArrowRight" ? 1 : -1);
        }
    });
    track.tabIndex = 0;
    new ResizeObserver(() => {
        if (!expandedCard) {
            track.scrollLeft = activeCard.offsetLeft;
            normalizeLoop();
        }
    }).observe(track);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
        carouselInView = entry.isIntersecting && entry.intersectionRatio > 0;
        // Expanded playback is visible in its own dialog, independent of the track.
        if (expandedCard) return;
        const video = activeCard.querySelector("video");
        if (!carouselInView) {
            if (!video.paused && !video.ended) resumeWhenVisible = true;
            video.pause();
        } else if (resumeWhenVisible) {
            resumeVideo(video, true);
        }
    }, { threshold: 0 });
    visibilityObserver.observe(track);
    // Wait until a quarter of the first card is visible before starting once.
    const firstCard = originals[0];
    const firstCardObserver = new IntersectionObserver((entries) => {
        if (!initialAutoplayPending) {
            firstCardObserver.disconnect();
            return;
        }
        if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.25)) {
            firstCardObserver.disconnect();
            firstCard.querySelector("video").muted = true;
            playCard(firstCard);
        }
    }, { threshold: 0.25 });
    firstCardObserver.observe(firstCard);
})();
