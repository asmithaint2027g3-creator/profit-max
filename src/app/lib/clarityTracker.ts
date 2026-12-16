import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const CONSENT_STORAGE_KEY = 'trustgrid_cookie_consent';
const JOURNEY_STORAGE_KEY = 'pm_pseudonymous_journey_id';
const CONSENT_EVENT_NAME = 'pm:cookie-consent-changed';

declare global {
  interface Window {
    clarity?: ((...args: any[]) => void) & { q?: any[] };
  }
}

let clarityScriptInjected = false;

export function getClarityProjectId(): string {
  try {
    return String((import.meta as any)?.env?.VITE_CLARITY_PROJECT_ID || '').trim();
  } catch {
    return '';
  }
}

export function hasClarityTrackingConsent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) === 'accepted';
  } catch {
    return false;
  }
}

export function isPublicClarityRoute(pathname: string): boolean {
  const path = String(pathname || '/').toLowerCase();
  if (path.startsWith('/admin') || path.startsWith('/workspace')) return false;
  return true;
}

export function getPseudonymousJourneyId(): string | null {
  if (typeof window === 'undefined' || !hasClarityTrackingConsent()) return null;
  try {
    let existing = window.sessionStorage.getItem(JOURNEY_STORAGE_KEY);
    if (!existing) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      existing = `pmj_${rand}`;
      window.sessionStorage.setItem(JOURNEY_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return null;
  }
}

export function notifyClarityConsentChange(consent: 'accepted' | 'declined'): void {
  if (typeof window === 'undefined') return;
  if (consent === 'declined' && typeof window.clarity === 'function') {
    try {
      window.clarity('consent', false);
    } catch {
      // Ignore Clarity API errors
    }
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: { consent } }));
}

function ensureClarityScript(projectId: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!projectId || !hasClarityTrackingConsent()) return false;

  if (!window.clarity) {
    const fn: any = function (...args: any[]) {
      (fn.q = fn.q || []).push(args);
    };
    window.clarity = fn;
  }

  if (!clarityScriptInjected && !document.querySelector(`script[data-clarity-project="${projectId}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(projectId)}`;
    script.setAttribute('data-clarity-project', projectId);
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript?.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.head.appendChild(script);
    }
    clarityScriptInjected = true;
  }

  try {
    window.clarity('consent', true);
    const journeyId = getPseudonymousJourneyId();
    if (journeyId) {
      // Official Clarity Identify API with pseudonymous ID only (never PII)
      window.clarity('identify', journeyId);
    }
  } catch {
    // Non-blocking
  }
  return true;
}

export function trackClarityRouteView(pathname: string, search = ''): void {
  const projectId = getClarityProjectId();
  if (!projectId || !isPublicClarityRoute(pathname) || !hasClarityTrackingConsent()) return;
  if (!ensureClarityScript(projectId) || typeof window.clarity !== 'function') return;

  try {
    window.clarity('set', 'page_path', pathname);
    const sp = new URLSearchParams(search || '');
    const utmCampaign = sp.get('utm_campaign');
    const utmSource = sp.get('utm_source');
    const utmMedium = sp.get('utm_medium');
    if (utmCampaign) window.clarity('set', 'campaign', utmCampaign.slice(0, 80));
    if (utmSource) window.clarity('set', 'utm_source', utmSource.slice(0, 80));
    if (utmMedium) window.clarity('set', 'utm_medium', utmMedium.slice(0, 80));
    window.clarity('event', 'spa_page_view');
  } catch {
    // Non-blocking
  }
}

export function trackClarityFormInteraction(formName: string, stage: 'started' | 'submitted'): void {
  const projectId = getClarityProjectId();
  if (!projectId || !hasClarityTrackingConsent() || typeof window.clarity !== 'function') return;
  try {
    // Never pass PII, email, phone, or form values — only form identifier and stage
    const safeForm = String(formName || 'lead_form').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
    window.clarity('set', 'form_name', safeForm);
    window.clarity('event', `form_${stage}`);
  } catch {
    // Non-blocking
  }
}

export function useClarityTracking(): void {
  const location = useLocation();
  const landingRecorded = useRef(false);

  useEffect(() => {
    const apply = () => {
      if (!isPublicClarityRoute(location.pathname) || !hasClarityTrackingConsent()) return;
      const projectId = getClarityProjectId();
      if (!projectId) return;
      if (ensureClarityScript(projectId) && typeof window.clarity === 'function' && !landingRecorded.current) {
        landingRecorded.current = true;
        try {
          window.clarity('set', 'landing_page', location.pathname);
        } catch {
          // Non-blocking
        }
      }
      trackClarityRouteView(location.pathname, location.search);
    };

    apply();
    window.addEventListener(CONSENT_EVENT_NAME, apply);
    return () => window.removeEventListener(CONSENT_EVENT_NAME, apply);
  }, [location.pathname, location.search]);
}
