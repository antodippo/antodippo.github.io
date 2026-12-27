(function () {
	'use strict';

	var html = document.documentElement;
	var body = document.body;
	var STORAGE_KEY = 'darkMode';

	var toggleButtons = Array.prototype.slice.call(
		document.querySelectorAll('[data-theme-toggle]')
	);

	function applyTheme(isDark) {
		html.setAttribute('data-theme', isDark ? 'dark' : 'light');
		body.classList.toggle('dark-mode', isDark);
		var label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
		toggleButtons.forEach(function (btn) {
			btn.setAttribute('aria-label', label);
			btn.setAttribute('title', label);
			btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
		});
	}

	applyTheme(html.getAttribute('data-theme') === 'dark');

	toggleButtons.forEach(function (btn) {
		btn.addEventListener('click', function () {
			var nextDark = html.getAttribute('data-theme') !== 'dark';
			try {
				localStorage.setItem(STORAGE_KEY, String(nextDark));
			} catch (e) { /* private mode */ }
			applyTheme(nextDark);
		});
	});

	// Mobile drawer
	var menuToggle = document.getElementById('menu-toggle');
	var backdrop = document.getElementById('nav-backdrop');
	var navLinks = Array.prototype.slice.call(
		document.querySelectorAll('#nav a[href^="#"]')
	);

	function setNavOpen(open) {
		body.classList.toggle('nav-open', open);
		if (menuToggle) {
			menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
			menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
		}
	}

	if (menuToggle) {
		menuToggle.addEventListener('click', function () {
			setNavOpen(!body.classList.contains('nav-open'));
		});
	}

	if (backdrop) {
		backdrop.addEventListener('click', function () {
			setNavOpen(false);
		});
	}

	document.addEventListener('keydown', function (event) {
		if (event.key === 'Escape' && body.classList.contains('nav-open')) {
			setNavOpen(false);
			if (menuToggle) menuToggle.focus();
		}
	});

	// Active section scroll-spy
	var sections = navLinks
		.map(function (link) {
			var id = link.getAttribute('href').slice(1);
			return document.getElementById(id);
		})
		.filter(Boolean);

	var lockedId = null;
	var lockTimer = null;

	function setActive(id) {
		navLinks.forEach(function (link) {
			var active = link.getAttribute('href') === '#' + id;
			link.classList.toggle('active', active);
			if (active) {
				link.setAttribute('aria-current', 'true');
			} else {
				link.removeAttribute('aria-current');
			}
		});
	}

	navLinks.forEach(function (link) {
		link.addEventListener('click', function () {
			var id = link.getAttribute('href').slice(1);
			lockedId = id;
			setActive(id);
			setNavOpen(false);
			if (lockTimer) clearTimeout(lockTimer);
			lockTimer = setTimeout(function () {
				lockedId = null;
			}, 750);
		});
	});

	if ('IntersectionObserver' in window && sections.length) {
		var observer = new IntersectionObserver(
			function (entries) {
				if (lockedId) return;
				var visible = entries.filter(function (entry) {
					return entry.isIntersecting;
				});
				if (!visible.length) return;
				visible.sort(function (a, b) {
					return a.boundingClientRect.top - b.boundingClientRect.top;
				});
				setActive(visible[0].target.id);
			},
			{
				rootMargin: '-20% 0px -60% 0px',
				threshold: 0
			}
		);

		sections.forEach(function (section) {
			observer.observe(section);
		});
	}

	window.addEventListener(
		'scroll',
		function () {
			if (lockedId || !sections.length) return;
			var atBottom =
				window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
			if (atBottom) {
				setActive(sections[sections.length - 1].id);
			}
		},
		{ passive: true }
	);
})();