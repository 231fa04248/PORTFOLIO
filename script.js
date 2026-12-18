(function () {
  "use strict";

  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const toastEl = document.getElementById("toast");
  const yearEl = document.getElementById("current-year");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ========================================================================
     Toast Notification Helper
     ======================================================================== */
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  /* ========================================================================
     Theme Toggle
     ======================================================================== */
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = current === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("portfolio-theme", next);
      } catch (e) {}
      showToast(`Switched to ${next} theme`);
    });
  }

  /* ========================================================================
     Mobile Navigation Drawer
     ======================================================================== */
  function setMobileDrawer(open) {
    if (!mobileMenuToggle || !mobileDrawer) return;
    mobileMenuToggle.setAttribute("aria-expanded", String(open));
    mobileDrawer.hidden = !open;
  }

  if (mobileMenuToggle && mobileDrawer) {
    mobileMenuToggle.addEventListener("click", () => {
      const isOpen = mobileMenuToggle.getAttribute("aria-expanded") === "true";
      setMobileDrawer(!isOpen);
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMobileDrawer(false));
    });

    const desktopQuery = window.matchMedia("(min-width: 901px)");
    const handleDesktopChange = (e) => {
      if (e.matches) setMobileDrawer(false);
    };
    if (desktopQuery.addEventListener) {
      desktopQuery.addEventListener("change", handleDesktopChange);
    } else if (desktopQuery.addListener) {
      desktopQuery.addListener(handleDesktopChange);
    }
  }

  /* ========================================================================
     Hero Terminal Tabs
     ======================================================================== */
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      tabButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      tabPanels.forEach((panel) => {
        const match = panel.id === `tab-${target}`;
        panel.classList.toggle("active", match);
        panel.hidden = !match;
      });
    });
  });

  /* ========================================================================
     Skill Category Filtering & Skill Tag Stagger
     ======================================================================== */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const skillsViewport = document.getElementById("skills-viewport");
  const skillsGrid = document.getElementById("skills-grid");
  const skillCards = document.querySelectorAll(".skill-card");
  const originalSkillCards = Array.from(skillCards);
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let skillsGridObserver = null;
  let skillsSequenceTimer = null;
  let skillsSequenceToken = 0;
  let isTrainSliding = false;

  function getCenterTranslateX(targetCard) {
    if (!skillsViewport || !skillsGrid || !targetCard) return 0;
    const padLeft = parseFloat(getComputedStyle(skillsViewport).paddingLeft) || 0;
    const cardCenter = padLeft + targetCard.offsetLeft + targetCard.offsetWidth / 2;
    return skillsViewport.clientWidth / 2 - cardCenter;
  }

  function arrangeCenteredTrainOrder(cards) {
    if (!skillsGrid) return cards;
    const ordered =
      cards.length >= 3 ? [cards[cards.length - 1], ...cards.slice(0, -1)] : cards.slice();
    ordered.forEach((c) => skillsGrid.appendChild(c));
    return ordered;
  }

  function centerActiveTrainCard(targetCard) {
    if (!skillsGrid || !targetCard) return;
    skillsGrid.style.transition = "none";
    skillsGrid.style.transform = `translateX(${getCenterTranslateX(targetCard)}px)`;
  }

  function cancelSkillsSequence() {
    if (skillsSequenceTimer) {
      clearTimeout(skillsSequenceTimer);
      skillsSequenceTimer = null;
    }
    skillsSequenceToken += 1;
    isTrainSliding = false;
    if (skillsGrid) {
      skillsGrid.style.transition = "";
      skillsGrid.style.transform = "translateX(0)";
    }
  }

  function setCardTagsState(card, showAll) {
    const tagList = card.querySelector(".tag-list");
    if (tagList && showAll) {
      tagList.style.minHeight = "";
    }
    card.querySelectorAll(".tag").forEach((tag) => {
      const fullText = tag.dataset.fullText || tag.textContent.trim();
      tag.classList.remove("is-tag-waiting", "is-tag-typing", "is-tag-typed");
      if (showAll) {
        tag.textContent = fullText;
        tag.classList.add("is-tag-typed");
      } else {
        tag.textContent = "";
        tag.classList.add("is-tag-waiting");
      }
    });
  }

  function startSkillsTrain(cards, initialDelay = 360) {
    cancelSkillsSequence();
    const visibleCards = Array.from(cards);
    if (!visibleCards.length || !skillsGrid) return;

    const isSingle = visibleCards.length === 1;
    skillsGrid.classList.toggle("skills-grid--single", isSingle);
    if (skillsViewport) {
      skillsViewport.classList.toggle("skills-viewport--single", isSingle);
    }

    const orderedCards = isSingle ? visibleCards : arrangeCenteredTrainOrder(visibleCards);
    const centerIdx = orderedCards.length >= 3 ? 1 : 0;

    originalSkillCards.forEach((c) => c.classList.remove("is-card-active"));
    orderedCards[centerIdx].classList.add("is-card-active");

    if (prefersReducedMotion) {
      orderedCards.forEach((card) => setCardTagsState(card, true));
      return;
    }

    if (!isSingle) {
      centerActiveTrainCard(orderedCards[centerIdx]);
      void skillsGrid.offsetWidth;
      skillsGrid.style.transition = "";
    }

    const token = skillsSequenceToken;
    orderedCards.forEach((card, idx) => {
      setCardTagsState(card, idx !== centerIdx);
    });

    const schedule = (fn, ms) => {
      skillsSequenceTimer = setTimeout(() => {
        if (skillsSequenceToken !== token) return;
        fn();
      }, ms);
    };

    const runActiveCardTyping = () => {
      const currentVisible = Array.from(skillsGrid.children).filter(
        (c) => !c.classList.contains("is-hidden")
      );
      if (!currentVisible.length) return;

      const activeSlot = currentVisible.length >= 3 ? 1 : 0;
      const activeCard = currentVisible[activeSlot];
      originalSkillCards.forEach((c) => c.classList.remove("is-card-active"));
      activeCard.classList.add("is-card-active");

      const tagList = activeCard.querySelector(".tag-list");
      if (tagList && tagList.offsetHeight > 0) {
        tagList.style.minHeight = `${tagList.offsetHeight}px`;
      }
      setCardTagsState(activeCard, false);

      const tags = Array.from(activeCard.querySelectorAll(".tag"));
      let tagIdx = 0;
      let charIdx = 0;

      const advanceAfterHover = () => {
        if (currentVisible.some((c) => c.matches(":hover"))) {
          schedule(advanceAfterHover, 300);
          return;
        }

        if (currentVisible.length <= 1) {
          schedule(runActiveCardTyping, 250);
          return;
        }

        const nextSlot = activeSlot + 1 < currentVisible.length ? activeSlot + 1 : 0;
        const nextCard = currentVisible[nextSlot];
        const nextX = getCenterTranslateX(nextCard);

        isTrainSliding = true;
        activeCard.classList.add("is-settled");
        nextCard.classList.add("is-settled");
        activeCard.classList.remove("is-card-active");
        nextCard.classList.add("is-card-active");

        skillsGrid.style.transition = "transform 720ms cubic-bezier(0.22, 1, 0.36, 1)";
        skillsGrid.style.transform = `translateX(${nextX}px)`;

        schedule(() => {
          skillsGrid.style.transition = "none";
          if (currentVisible.length >= 3) {
            skillsGrid.appendChild(currentVisible[0]);
            centerActiveTrainCard(nextCard);
          } else {
            skillsGrid.appendChild(activeCard);
            centerActiveTrainCard(nextCard);
          }
          void skillsGrid.offsetWidth;
          skillsGrid.style.transition = "";
          isTrainSliding = false;
          schedule(runActiveCardTyping, 220);
        }, 740);
      };

      const stepType = () => {
        if (!tags.length || tagIdx >= tags.length) {
          if (tagList) tagList.style.minHeight = "";
          schedule(advanceAfterHover, currentVisible.length <= 1 ? 2000 : 1150);
          return;
        }

        const tag = tags[tagIdx];
        const fullText = tag.dataset.fullText || "";

        if (charIdx === 0) {
          tag.classList.remove("is-tag-waiting", "is-tag-typed");
          tag.classList.add("is-tag-typing");
        }

        if (charIdx < fullText.length) {
          charIdx += 1;
          tag.textContent = fullText.slice(0, charIdx);
          const charDelay = fullText.length > 12 ? 42 : 58;
          schedule(stepType, charDelay);
        } else {
          tag.classList.remove("is-tag-typing");
          tag.classList.add("is-tag-typed");
          tagIdx += 1;
          charIdx = 0;
          if (tagIdx < tags.length) {
            schedule(stepType, 160);
          } else {
            stepType();
          }
        }
      };

      stepType();
    };

    schedule(runActiveCardTyping, initialDelay);
  }

  if (!prefersReducedMotion) {
    arrangeCenteredTrainOrder(originalSkillCards);
  }

  originalSkillCards.forEach((card, cardIdx) => {
    card.dataset.cardIdx = String(cardIdx);
    card.querySelectorAll(".tag").forEach((tag) => {
      const fullText = tag.textContent.trim();
      tag.dataset.fullText = fullText;
      tag.setAttribute("aria-label", fullText);
    });
    card.addEventListener("transitionend", (e) => {
      if (e.target === card && e.propertyName === "transform" && card.classList.contains("is-visible")) {
        card.classList.add("is-settled");
      }
    });
    if (cardIdx === 0) {
      card.classList.add("is-card-active");
      if (!prefersReducedMotion && "IntersectionObserver" in window) {
        setCardTagsState(card, false);
      }
    }
  });

  if (!prefersReducedMotion && skillsGrid && originalSkillCards.length >= 3) {
    centerActiveTrainCard(originalSkillCards[0]);
  }

  window.addEventListener("resize", () => {
    if (prefersReducedMotion || isTrainSliding || !skillsGrid || skillsGrid.classList.contains("skills-grid--single")) {
      return;
    }
    const activeCard = skillsGrid.querySelector(".skill-card.is-card-active");
    if (activeCard) centerActiveTrainCard(activeCard);
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.getAttribute("data-filter");
      filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
      cancelSkillsSequence();

      if (skillsGrid) {
        if (skillsGridObserver) skillsGridObserver.unobserve(skillsGrid);
        skillsGrid.classList.add("is-visible");
      }

      const visibleCards = [];
      originalSkillCards.forEach((card) => {
        const category = card.getAttribute("data-category");
        const visible = filter === "all" || category === filter;
        card.classList.remove("is-visible", "is-settled");
        card.classList.toggle("is-hidden", !visible);

        if (visible) {
          visibleCards.push(card);
        } else {
          setCardTagsState(card, true);
        }
      });

      const orderedVisible =
        visibleCards.length >= 3 ? arrangeCenteredTrainOrder(visibleCards) : visibleCards;

      if (skillsGrid && !prefersReducedMotion && orderedVisible.length > 1) {
        centerActiveTrainCard(orderedVisible[orderedVisible.length >= 3 ? 1 : 0]);
      }

      orderedVisible.forEach((card, idx) => {
        card.style.setProperty("--appear-i", String(idx));
        if (!prefersReducedMotion) void card.offsetWidth;
        card.classList.add("is-visible");
      });

      startSkillsTrain(visibleCards, 260);
    });
  });

  /* ========================================================================
     Copy to Clipboard (with file:// fallback)
     ======================================================================== */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {}
    }

    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.left = "-9999px";
    document.body.appendChild(helper);
    helper.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(helper);
    return ok;
  }

  document.querySelectorAll(".copy-trigger").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy");
      if (!value) return;
      const copied = await copyText(value);
      showToast(copied ? `Copied: ${value}` : `Copy failed — value is ${value}`);
    });
  });

  /* ========================================================================
     Project Card Preview Switchers
     ======================================================================== */
  const previewTabs = document.querySelectorAll(".preview-tab");

  previewTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const group = btn.getAttribute("data-preview-group");
      const target = btn.getAttribute("data-preview-target");
      if (!group || !target) return;

      document
        .querySelectorAll(`.preview-tab[data-preview-group="${group}"]`)
        .forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });

      const card = btn.closest(".preview-window");
      if (!card) return;
      card.querySelectorAll(".preview-pane").forEach((pane) => {
        const match = pane.id === target;
        pane.classList.toggle("active", match);
        pane.hidden = !match;
      });
    });
  });

  /* ========================================================================
     Project Architecture Details Modal
     ======================================================================== */
  const projectDetails = {
    alzheimers: {
      meta: "2025 · Machine Learning Developer",
      title: "Alzheimer’s Disease Detection System",
      summary:
        "End-to-end medical imaging classification platform built around a ResNet50 architecture for multi-stage Alzheimer’s disease screening across four clinical dementia categories, addressing early detection where manual MRI inspection is slow and subjective.",
      pipeline: ["SQLite Auth (users.db)", "MRI Upload (JPG/PNG)", "ResNet50 (6,400 MRIs)", "4-Stage Chart & Dashboard"],
      highlights: [
        "Trained and evaluated across 6,400 MRI scans organized into train/test splits covering 4 stages: NonDemented, VeryMildDemented, MildDemented, and ModerateDemented.",
        "Engineered a modular project structure using trainfinal.py and utils.py for model training and evaluation, exporting trained weights (alzheimer_best.pth, alzheimer_model.h5) and diagnostic plots (accuracy.png, loss.png, confusion_matrix.png).",
        "Built a wide-layout Streamlit web app (app.py) with SQLite (users.db) user registration/login, st.session_state access control, and multi-page navigation (Home, Prediction, Dashboard, Logout).",
        "Implemented drag-and-drop MRI upload (JPG, PNG, JPEG up to 200 MB) returning predicted dementia stage, confidence score, and a 4-class probability distribution bar chart.",
        "Added an Evaluation Dashboard displaying model loss curves and a 4-class confusion matrix heatmap, while maintaining 114 ms average inference latency per image on CPU."
      ],
      stack: ["Python", "Streamlit", "TensorFlow", "PyTorch", "SQLite"],
      metrics: [
        { label: "Model Backbone", value: "ResNet50 (4 Classes)" },
        { label: "Dataset Volume", value: "6,400 MRI Images" },
        { label: "CPU Inference Latency", value: "114 ms / image" },
        { label: "App & Auth Storage", value: "Streamlit + SQLite (users.db)" }
      ]
    },
    skillassess: {
      meta: "2026 · Full-Stack Developer",
      title: "Skill Assess: Secure Digital Exam Portal with AI Proctoring",
      summary:
        "Full-stack, role-based examination platform (React 18, Node.js, Express.js, MongoDB/Mongoose, Electron) managing the complete digital assessment lifecycle—from OTP registration and secure-browser lockdown to AI proctoring, automated coding grading, analytics, and an AI Practice Lab.",
      pipeline: ["Email OTP + JWT RBAC", "Electron Lockdown", "BlazeFace & Coco-SSD", "Python/JS Grading + Analytics"],
      highlights: [
        "Authentication & 3-Role RBAC: Built email OTP registration, bcrypt password hashing, JWT stateless verification (authenticateToken & authorizeRoles middleware), React ProtectedRoute guards, and admin-controlled faculty account approval (pending/approved/rejected).",
        "Exam & Question Engine: Supports MCQ, Coding, and Mixed exams with scheduling, duplicate-attempt prevention, and bulk document-based question import (POST /import via multer).",
        "Electron Secure Browser & Lockdown: Implemented a desktop exam wrapper with preload bridge communication, exam mode toggling, fullscreen enforcement, focus lock, right-click/copy-paste blocking, and restricted keyboard shortcuts.",
        "Real-Time AI Proctoring & Risk Scoring: Combined visibilitychange tab-switch & window-blur listeners with TensorFlow.js (BlazeFace for single/multiple-face checks and Coco-SSD for mobile phone detection) to generate live warnings and a 0–100 Risk Score (Low/Medium/High).",
        "Coding Evaluation & Analytics: Executes Python and JavaScript candidate code against hidden test cases on the server (stored as CodingSubmission with ProctoringSummary), alongside Score-vs-Risk trend charts, top-risk attempt tracking, and plagiarism match analysis.",
        "AI Practice Lab & QA Verification: Integrated local Ollama API (or OpenAI Responses API) for topic study guides and practice quizzes isolated from official records; verified across 22 formal test cases (AUTH-01–07, EXAM-01–05, QST-01–05, SEC-01–05)."
      ],
      stack: [
        "React 18",
        "React Router",
        "Node.js",
        "Express.js",
        "MongoDB / Mongoose",
        "Electron",
        "JWT + bcrypt",
        "TensorFlow.js (BlazeFace / Coco-SSD)",
        "Ollama / OpenAI API"
      ],
      metrics: [
        { label: "Core Stack", value: "MERN + Electron + Mongoose" },
        { label: "Security & RBAC", value: "Email OTP · bcrypt · JWT (3 Roles)" },
        { label: "Proctoring AI", value: "BlazeFace + Coco-SSD (0–100 Risk)" },
        { label: "Coding & Practice", value: "Python/JS Hidden Tests + Ollama" }
      ]
    }
  };

  const projectModal = document.getElementById("project-modal");
  const modalProjectMeta = document.getElementById("modal-project-meta");
  const modalProjectTitle = document.getElementById("modal-project-title");
  const modalProjectBody = document.getElementById("modal-project-body");
  const closeProjectModalBtn = document.getElementById("close-project-modal");

  let lastTriggerBtn = null;

  function openProjectModal(key, trigger) {
    const data = projectDetails[key];
    if (!data || !projectModal) return;
    lastTriggerBtn = trigger || null;

    modalProjectMeta.textContent = data.meta;
    modalProjectTitle.textContent = data.title;

    const metricsHtml = data.metrics
      .map(
        (m) => `
        <div class="modal-box">
          <div class="contact-label">${m.label}</div>
          <div style="font-weight:600;color:var(--text);margin-top:0.2rem;">${m.value}</div>
        </div>`
      )
      .join("");

    const pipelineHtml = Array.isArray(data.pipeline)
      ? `<div class="pipeline-diagram">${data.pipeline
          .map(
            (step, idx) =>
              `<div class="pipe-node"><span class="pipe-step">0${idx + 1}</span><span>${step}</span></div>`
          )
          .join('<span class="pipe-arrow">→</span>')}</div>`
      : "";

    const bulletsHtml = data.highlights.map((item) => `<li>${item}</li>`).join("");
    const tagsHtml = data.stack.map((t) => `<span class="tag">${t}</span>`).join("");

    modalProjectBody.innerHTML = `
      <p>${data.summary}</p>
      ${pipelineHtml}
      <div class="modal-grid">${metricsHtml}</div>
      <div>
        <h4>Key Engineering Highlights</h4>
        <ul>${bulletsHtml}</ul>
      </div>
      <div>
        <h4>Technologies Used</h4>
        <div class="tag-list">${tagsHtml}</div>
      </div>
    `;

    projectModal.hidden = false;
    document.body.style.overflow = "hidden";
    closeProjectModalBtn.focus();
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.style.overflow = "";
    if (lastTriggerBtn) {
      lastTriggerBtn.focus();
      lastTriggerBtn = null;
    }
  }

  document.querySelectorAll(".project-detail-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      openProjectModal(btn.getAttribute("data-project"), btn);
    });
  });

  if (closeProjectModalBtn) {
    closeProjectModalBtn.addEventListener("click", () => closeModal(projectModal));
  }

  if (projectModal) {
    projectModal.addEventListener("click", (e) => {
      if (e.target === projectModal) closeModal(projectModal);
    });
  }

  /* ========================================================================
     Printable Resume Modal
     ======================================================================== */
  const resumeModal = document.getElementById("resume-modal");
  const openResumeBtn = document.getElementById("open-resume-btn");
  const heroResumeBtn = document.getElementById("hero-resume-btn");
  const closeResumeBtn = document.getElementById("close-resume-modal");
  const printResumeBtn = document.getElementById("print-resume-btn");

  function openResumeModal(trigger) {
    if (!resumeModal) return;
    lastTriggerBtn = trigger || null;
    resumeModal.hidden = false;
    document.body.style.overflow = "hidden";
    closeResumeBtn.focus();
  }

  if (openResumeBtn) {
    openResumeBtn.addEventListener("click", () => openResumeModal(openResumeBtn));
  }
  if (heroResumeBtn) {
    heroResumeBtn.addEventListener("click", () => openResumeModal(heroResumeBtn));
  }
  if (closeResumeBtn) {
    closeResumeBtn.addEventListener("click", () => closeModal(resumeModal));
  }
  if (resumeModal) {
    resumeModal.addEventListener("click", (e) => {
      if (e.target === resumeModal) closeModal(resumeModal);
    });
  }
  if (printResumeBtn) {
    printResumeBtn.addEventListener("click", () => {
      window.print();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal(projectModal);
      closeModal(resumeModal);
      setMobileDrawer(false);
    }
  });

  /* ========================================================================
     Scroll Progress, Stagger Reveals, Card Spotlight & Nav Spy
     ======================================================================== */
  const scrollProgress = document.getElementById("scroll-progress");
  const typedRoleEl = document.getElementById("typed-role");
  const revealEls = document.querySelectorAll(".reveal");
  const navLinks = document.querySelectorAll(".nav-links a");
  const sections = document.querySelectorAll("main section[id]");

  if (typedRoleEl && !prefersReducedMotion) {
    const roles = [
      "Computer Science Student",
      "Full-Stack Developer",
      "Web Developer",
      "Python Developer",
      "Machine Learning Developer",
      "Deep Learning Developer"
    ];
    let roleIdx = 0;
    let charIdx = roles[0].length;
    let deleting = false;

    const tickRole = () => {
      const current = roles[roleIdx];
      if (!deleting) {
        if (charIdx < current.length) {
          charIdx += 1;
          typedRoleEl.textContent = current.slice(0, charIdx);
          setTimeout(tickRole, 90);
        } else {
          deleting = true;
          setTimeout(tickRole, 2300);
        }
      } else {
        if (charIdx > 0) {
          charIdx -= 1;
          typedRoleEl.textContent = current.slice(0, charIdx);
          setTimeout(tickRole, 52);
        } else {
          deleting = false;
          roleIdx = (roleIdx + 1) % roles.length;
          setTimeout(tickRole, 420);
        }
      }
    };

    setTimeout(() => {
      deleting = true;
      tickRole();
    }, 1800);
  }

  if (scrollProgress) {
    let scrollTicking = false;
    const updateScrollProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
      scrollProgress.style.transform = `scaleX(${ratio})`;
      scrollTicking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!scrollTicking) {
          requestAnimationFrame(updateScrollProgress);
          scrollTicking = true;
        }
      },
      { passive: true }
    );
    updateScrollProgress();
  }

  // Assign staggered reveal indices across card groups
  const staggerGroups = [
    ".projects-grid .project-card",
    ".timeline .timeline-item",
    ".cred-cards .cred-card",
    ".contact-methods .contact-row"
  ];

  staggerGroups.forEach((selector) => {
    document.querySelectorAll(selector).forEach((item, index) => {
      item.classList.add("stagger-item");
      item.style.setProperty("--stagger", String(index));
    });
  });

  // Subtle mouse-tracking radial spotlight on cards (desktop fine pointers only)
  if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
    const spotlightTargets = document.querySelectorAll(
      ".skill-card, .timeline-card, .cred-card, .contact-row, .about-panel, .hero-card"
    );
    spotlightTargets.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });
  }

  if ("IntersectionObserver" in window) {
    if (prefersReducedMotion) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      skillCards.forEach((card) => card.classList.add("is-visible"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.04, rootMargin: "0px 0px -24px 0px" }
      );

      revealEls.forEach((el) => {
        if (el !== skillsGrid) revealObserver.observe(el);
      });

      if (skillsGrid && skillCards.length) {
        skillsGridObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              skillsGrid.classList.add("is-visible");
              const currentOrder = Array.from(skillsGrid.children).filter(
                (c) => !c.classList.contains("is-hidden")
              );
              currentOrder.forEach((card, idx) => {
                card.style.setProperty("--appear-i", String(idx));
                card.classList.add("is-visible");
              });
              startSkillsTrain(originalSkillCards.filter((c) => !c.classList.contains("is-hidden")), 360);
              skillsGridObserver.unobserve(skillsGrid);
            });
          },
          { threshold: window.innerWidth <= 720 ? 0.08 : 0.14, rootMargin: "0px 0px -30px 0px" }
        );
        skillsGridObserver.observe(skillsGrid);
      }
    }

    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
          });
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );

    sections.forEach((sec) => navObserver.observe(sec));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
    skillCards.forEach((card) => card.classList.add("is-visible"));
  }
})();
