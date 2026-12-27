/*
 * Analytics reporting for antodippo.com.
 *
 * Tracks high-signal interactions that $pageview alone does not capture:
 * sidebar section navigation, outbound link clicks (including sub-sites under
 * antodippo.com and mailto links), and dark-mode theme changes.
 */
(function () {
	'use strict';

	if (!window.antodippoAnalytics || !window.posthog) {
		return;
	}

	var BEACON = { transport: 'sendBeacon', send_instantly: true };
	var MAX_LABEL_LEN = 96;

	function send(name, params, options) {
		try {
			if (options) {
				window.posthog.capture(name, params || {}, options);
			} else {
				window.posthog.capture(name, params || {});
			}
		} catch (e) { /* never break the page on analytics failure */ }
	}

	function cleanText(str) {
		return (str || '').replace(/\s+/g, ' ').trim();
	}

	function truncate(str, max) {
		if (str.length <= max) return str;
		return str.slice(0, max - 1).trimEnd() + '\u2026';
	}

	function getCategory(link, section, targetHost, isMailto) {
		if (isMailto) return 'email';
		if (section === 'footer') return 'license';
		if (section === 'blog') return 'blog';
		if (section === 'music') return 'music';
		if (link.closest('#software article') || (section === 'about' && targetHost === 'mappics.antodippo.com')) {
			return 'project';
		}
		if (link.closest('#software ul') || targetHost === 'sessionize.com' || targetHost === 'joind.in') {
			return 'talk';
		}
		if (section === 'header' || section === 'contact' || section === 'software') {
			return 'social';
		}
		return 'other';
	}

	function getLabel(link, section, targetHost, isMailto) {
		if (isMailto) return 'Email';

		var text = cleanText(link.textContent);

		if (section === 'about' && text.toLowerCase() === 'here') {
			return 'Mappics (about)';
		}

		var softwareArticle = link.closest('#software article');
		if (softwareArticle) {
			var projectH4 = softwareArticle.querySelector('h4');
			var projectName = cleanText(projectH4 ? projectH4.textContent : '');
			if (projectName && /^github\b/i.test(text)) {
				return truncate(projectName + ' \u2014 GitHub', MAX_LABEL_LEN);
			}
			if (projectName && (link.classList.contains('project-site') || /^https?:\/\//i.test(text))) {
				return truncate(projectName + ' \u2014 Site', MAX_LABEL_LEN);
			}
			if (text || projectName) {
				return truncate(text || projectName, MAX_LABEL_LEN);
			}
		}

		var softwareLi = link.closest('#software li');
		if (softwareLi && /^(slides|video)$/i.test(text)) {
			var suffix = ' (' + text.toLowerCase() + ')';
			var titleEl = softwareLi.querySelector('.talk-title');
			var talkTitle = titleEl
				? cleanText(titleEl.textContent)
				: cleanText(softwareLi.textContent).replace(/\s*\([^()]*?(?:video|slides)[^()]*\)\s*$/i, '').trim();
			if (talkTitle) {
				var maxTitle = MAX_LABEL_LEN - suffix.length;
				if (talkTitle.length > maxTitle) {
					talkTitle = talkTitle.slice(0, maxTitle - 1).trimEnd() + '\u2026';
				}
				return talkTitle + suffix;
			}
			return text;
		}

		if (text) {
			return truncate(text, MAX_LABEL_LEN);
		}

		var article = link.closest('article');
		if (article) {
			var h4 = article.querySelector('h4');
			var articleTitle = cleanText(h4 ? h4.textContent : '');
			if (articleTitle) {
				return truncate(articleTitle, MAX_LABEL_LEN);
			}
		}

		var img = link.querySelector('img[alt]');
		if (img) {
			var alt = cleanText(img.getAttribute('alt'));
			if (alt) {
				return truncate(alt, MAX_LABEL_LEN);
			}
		}

		var ariaLabel = cleanText(link.getAttribute('aria-label'));
		if (ariaLabel) {
			return truncate(ariaLabel, MAX_LABEL_LEN);
		}

		return truncate(targetHost || 'link', MAX_LABEL_LEN);
	}

	document.addEventListener('click', function (event) {
		if (!event.target || !event.target.closest) return;

		var navLink = event.target.closest('#nav a[href^="#"]');
		if (navLink) {
			var navHref = (navLink.getAttribute('href') || '').trim();
			if (navHref.length > 1) {
				send('section_nav', { section: navHref.slice(1) });
			}
			return;
		}

		var link = event.target.closest('a[href]');
		if (!link) return;

		var rawHref = (link.getAttribute('href') || '').trim();
		if (!/^(https?:|mailto:)/i.test(rawHref)) return;

		var isMailto = /^mailto:/i.test(rawHref);
		var targetHost = 'mailto';
		var targetUrl = 'mailto';

		if (!isMailto) {
			try {
				var parsed = new URL(rawHref, location.href);
				targetHost = parsed.hostname.toLowerCase();
				targetUrl = parsed.href;
			} catch (e) {
				return;
			}
		}

		var sectionEl = link.closest('section[id]');
		var section = (sectionEl && sectionEl.id) ? sectionEl.id : 'other';

		send('outbound_click', {
			section: section,
			category: getCategory(link, section, targetHost, isMailto),
			target_host: targetHost,
			target_url: targetUrl,
			label: getLabel(link, section, targetHost, isMailto)
		}, BEACON);
	});

	var toggles = document.querySelectorAll('[data-theme-toggle]');
	if (!toggles.length) {
		var singleToggle = document.getElementById('dark-mode-toggle');
		if (singleToggle) toggles = [singleToggle];
	}
	Array.prototype.forEach.call(toggles, function (toggle) {
		toggle.addEventListener('click', function () {
			send('theme_change', {
				theme: document.body.classList.contains('dark-mode') ? 'dark' : 'light'
			});
		});
	});
})();
