const header = document.querySelector('[data-header]');
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');

if (header) {
  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 35);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
}

if (menuToggle && mainNav) {
  const closeMenu = () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    mainNav.classList.remove('open');
    document.body.classList.remove('menu-open');
  };

  menuToggle.addEventListener('click', () => {
    const willOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(willOpen));
    mainNav.classList.toggle('open', willOpen);
    document.body.classList.toggle('menu-open', willOpen);
  });

  mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mainNav.classList.contains('open')) closeMenu();
  });
}

const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    }),
    { threshold: 0.12 }
  );
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('visible'));
}

document.querySelectorAll('[data-cabin-carousel]').forEach((carousel) => {
  const slides = [...carousel.querySelectorAll('[data-cabin-image]')];
  const dots = [...carousel.querySelectorAll('[data-cabin-dot]')];
  const previous = carousel.querySelector('[data-cabin-prev]');
  const next = carousel.querySelector('[data-cabin-next]');
  if (slides.length < 2) return;
  let activeIndex = slides.findIndex((slide) => slide.classList.contains('active'));
  if (activeIndex < 0) activeIndex = 0;

  const showSlide = (requestedIndex) => {
    activeIndex = (requestedIndex + slides.length) % slides.length;
    slides.forEach((slide, index) => {
      const active = index === activeIndex;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', String(!active));
      if (dots[index]) {
        dots[index].classList.toggle('active', active);
        dots[index].setAttribute('aria-pressed', String(active));
      }
    });
  };

  dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));
  previous?.addEventListener('click', () => showSlide(activeIndex - 1));
  next?.addEventListener('click', () => showSlide(activeIndex + 1));
});

document.querySelectorAll('[data-photo-track]').forEach((track) => {
  const gallery = track.closest('.video-gallery');
  const previous = gallery?.querySelector('[data-photo-prev]');
  const next = gallery?.querySelector('[data-photo-next]');
  if (!previous || !next) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let autoplayTimer;
  const getCardStep = () => {
    const firstCard = track.querySelector('.video-gallery-card');
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    return firstCard ? firstCard.getBoundingClientRect().width + gap : track.clientWidth;
  };
  const updateControls = () => {
    const maxScroll = track.scrollWidth - track.clientWidth;
    previous.disabled = maxScroll <= 2;
    next.disabled = maxScroll <= 2;
  };
  const moveRight = () => {
    const cardStep = getCardStep();
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 2) return;

    if (track.scrollLeft > 2 && track.scrollLeft + cardStep >= maxScroll - 2) {
      const firstCard = track.querySelector('.video-gallery-card');
      if (firstCard) {
        track.append(firstCard);
        track.scrollLeft = Math.max(0, track.scrollLeft - cardStep);
      }
    }
    track.scrollBy({ left: cardStep, behavior: 'smooth' });
  };
  const moveLeft = () => {
    const cardStep = getCardStep();
    if (track.scrollWidth - track.clientWidth <= 2) return;

    if (track.scrollLeft <= 2) {
      const lastCard = track.querySelector('.video-gallery-card:last-child');
      if (lastCard) {
        track.prepend(lastCard);
        track.scrollLeft += cardStep;
      }
    }
    track.scrollBy({ left: -cardStep, behavior: 'smooth' });
  };
  const stopAutoplay = () => {
    window.clearInterval(autoplayTimer);
    autoplayTimer = undefined;
  };
  const startAutoplay = () => {
    stopAutoplay();
    if (document.hidden || reducedMotion.matches || gallery.matches(':hover') || gallery.contains(document.activeElement)) return;
    if (track.scrollWidth - track.clientWidth > 2) {
      autoplayTimer = window.setInterval(moveRight, 4000);
    }
  };

  previous.addEventListener('click', moveLeft);
  next.addEventListener('click', moveRight);
  track.addEventListener('scroll', updateControls, { passive: true });
  gallery.addEventListener('mouseenter', stopAutoplay);
  gallery.addEventListener('mouseleave', startAutoplay);
  gallery.addEventListener('focusin', stopAutoplay);
  gallery.addEventListener('focusout', () => window.setTimeout(startAutoplay, 0));
  document.addEventListener('visibilitychange', () => (document.hidden ? stopAutoplay() : startAutoplay()));
  reducedMotion.addEventListener?.('change', startAutoplay);
  window.addEventListener('resize', () => {
    updateControls();
    startAutoplay();
  }, { passive: true });
  updateControls();
  startAutoplay();
});

const cabinInquiryMessage = document.querySelector('[data-booking-form] [name="message"]');
if (cabinInquiryMessage) {
  document.querySelectorAll('[data-cabin-inquiry]').forEach((link) => {
    link.addEventListener('click', () => {
      cabinInquiryMessage.value = `Me interesa consultar disponibilidad para ${link.dataset.cabinInquiry}.`;
    });
  });
}

const testimonials = [...document.querySelectorAll('.testimonial')];
if (testimonials.length > 1) {
  const testimonialsTrack = document.querySelector('[data-testimonials]');
  const testimonialPrev = document.querySelector('[data-testimonial-prev]');
  const testimonialNext = document.querySelector('[data-testimonial-next]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TESTIMONIAL_DELAY = 5000;
  const TESTIMONIAL_TRANSITION = 700;
  let activeTestimonial = 0;
  let testimonialTimer;
  let testimonialAnimating = false;
  let swipeStartX = null;
  let swipeStartY = null;

  testimonials.forEach((testimonial, index) => {
    testimonial.setAttribute('role', 'group');
    const guestName = testimonial.querySelector('strong')?.textContent || 'huésped';
    testimonial.setAttribute('aria-label', `Reseña de ${guestName}`);
    testimonial.setAttribute('aria-hidden', String(index !== activeTestimonial));
  });

  const updateTestimonial = (nextIndex, direction = 'next') => {
    const normalizedIndex = (nextIndex + testimonials.length) % testimonials.length;
    if (testimonialAnimating || normalizedIndex === activeTestimonial) return false;
    const currentTestimonial = testimonials[activeTestimonial];
    const nextTestimonial = testimonials[normalizedIndex];
    const incomingClass = direction === 'prev' ? 'from-left' : 'from-right';
    const outgoingClass = direction === 'prev' ? 'slide-out-right' : 'slide-out-left';

    testimonialAnimating = true;
    nextTestimonial.classList.add('active', incomingClass);
    nextTestimonial.getBoundingClientRect();
    currentTestimonial.setAttribute('aria-hidden', 'true');
    nextTestimonial.setAttribute('aria-hidden', 'false');
    activeTestimonial = normalizedIndex;

    window.requestAnimationFrame(() => {
      currentTestimonial.classList.add(outgoingClass);
      nextTestimonial.classList.remove(incomingClass);
    });
    window.setTimeout(() => {
      currentTestimonial.classList.remove('active', outgoingClass);
      testimonialAnimating = false;
    }, reducedMotion.matches ? 20 : TESTIMONIAL_TRANSITION);
    return true;
  };

  const stopAutoplay = () => {
    window.clearInterval(testimonialTimer);
    testimonialTimer = undefined;
  };
  const canAutoplay = () => !document.hidden;
  const startAutoplay = () => {
    stopAutoplay();
    if (canAutoplay()) testimonialTimer = window.setInterval(() => updateTestimonial(activeTestimonial + 1), TESTIMONIAL_DELAY);
  };
  const moveTestimonial = (step) => {
    if (updateTestimonial(activeTestimonial + step, step < 0 ? 'prev' : 'next')) startAutoplay();
  };

  testimonialPrev.addEventListener('click', () => moveTestimonial(-1));
  testimonialNext.addEventListener('click', () => moveTestimonial(1));
  testimonialsTrack.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') {
      swipeStartX = event.clientX;
      swipeStartY = event.clientY;
    }
  });
  testimonialsTrack.addEventListener('pointerup', (event) => {
    if (swipeStartX === null || swipeStartY === null) return;
    const distanceX = event.clientX - swipeStartX;
    const distanceY = event.clientY - swipeStartY;
    swipeStartX = null;
    swipeStartY = null;
    if (Math.abs(distanceX) > 45 && Math.abs(distanceX) > Math.abs(distanceY)) moveTestimonial(distanceX < 0 ? 1 : -1);
  });
  testimonialsTrack.addEventListener('pointercancel', () => { swipeStartX = null; swipeStartY = null; });

  startAutoplay();
  document.addEventListener('visibilitychange', () => document.hidden ? stopAutoplay() : startAutoplay());
}

const checkin = document.querySelector('#id_check_in');
const checkout = document.querySelector('#id_check_out');
if (checkin && checkout) {
  const today = new Date();
  const timezoneOffset = today.getTimezoneOffset() * 60000;
  const todayLocal = new Date(today.getTime() - timezoneOffset).toISOString().split('T')[0];
  const nextDay = (value) => {
    const [year, month, day] = value.split('-').map(Number);
    const next = new Date(year, month - 1, day + 1);
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
  };
  const updateCheckoutMin = () => {
    checkout.min = nextDay(checkin.value || todayLocal);
    if (checkout.value && checkout.value < checkout.min) checkout.value = '';
  };
  checkin.min = todayLocal;
  updateCheckoutMin();
  checkin.addEventListener('change', updateCheckoutMin);
}

const planSelect = document.querySelector('#id_plan');
if (planSelect) {
  document.querySelectorAll('[data-plan]').forEach((button) => {
    button.addEventListener('click', () => { planSelect.value = button.dataset.plan; });
  });
}

const supportsMobileShare = Boolean(navigator.share) && (
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
);
const supportsFileShare = typeof File !== 'undefined' && Boolean(navigator.canShare?.({
  files: [new File([new Uint8Array([0])], 'share-test.png', { type: 'image/png' })],
}));
const supportsPlanShare = Boolean(navigator.share) && (supportsMobileShare || supportsFileShare);
const whatsappShareUrl = (link) => `https://wa.me/?text=${encodeURIComponent(`${link.dataset.shareText}\n${link.dataset.shareUrl}`)}`;

const shareImageFiles = new WeakMap();
document.querySelectorAll('[data-plan-share]').forEach((link) => {
  shareImageFiles.set(link, fetch(link.dataset.shareImage)
    .then((response) => response.ok ? response.blob() : null)
    .catch(() => null));

  link.addEventListener('click', async (event) => {
    if (!supportsPlanShare) {
      link.href = whatsappShareUrl(link);
      return;
    }

    event.preventDefault();
    try {
      const shareData = {
        title: link.dataset.shareTitle,
        text: link.dataset.shareText,
        url: link.dataset.shareUrl,
      };
      const imageBlob = await shareImageFiles.get(link);
      if (imageBlob && typeof File !== 'undefined') {
        const imageFile = new File([imageBlob], 'tarjeta-plan.png', { type: imageBlob.type || 'image/png' });
        if (navigator.canShare?.({ files: [imageFile] })) shareData.files = [imageFile];
      }
      if (!supportsMobileShare && !shareData.files) {
        window.location.href = whatsappShareUrl(link);
        return;
      }
      await navigator.share(shareData);
    } catch (error) {
      if (error.name !== 'AbortError') window.location.href = whatsappShareUrl(link);
    }
  });
});

const bookingForm = document.querySelector('[data-booking-form]');
if (bookingForm) {
  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!bookingForm.reportValidity()) {
      return;
    }
    const data = new FormData(bookingForm);
    if (data.get('website')) return;
    const selectedText = (name) => {
      const field = bookingForm.elements.namedItem(name);
      return field?.selectedOptions?.[0]?.textContent.trim() || data.get(name) || '';
    };
    const formatDate = (value) => value
      ? new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
      : '';
    const plan = data.get('plan') ? selectedText('plan') : '';
    const lines = [
      'Hola Cabañas El Pinar, quisiera consultar disponibilidad:',
      '',
      `Nombre: ${data.get('full_name')}`,
      `Teléfono: ${data.get('phone')}`,
      data.get('email') ? `Correo: ${data.get('email')}` : null,
      plan ? `Plan de interés: ${plan}` : null,
      `Llegada: ${formatDate(data.get('check_in'))}`,
      `Salida: ${formatDate(data.get('check_out'))}`,
      `Huéspedes: ${selectedText('guests')}`,
      `Mascotas: ${selectedText('pets')}`,
      data.get('message') ? `Mensaje: ${data.get('message')}` : null,
      '',
      '¿Me pueden confirmar tarifa y disponibilidad?'
    ].filter((line) => line !== null);
    const note = document.querySelector('[data-form-note]');
    if (note) note.textContent = 'Abriendo WhatsApp con tu solicitud…';
    window.open(`https://wa.me/56986226060?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  });
}

const year = document.querySelector('[data-year]');
if (year) year.textContent = new Date().getFullYear();
