const API_BASE = '/api';

export function getStoredToken(): string | null {
  return localStorage.getItem('soc_lead_os_token');
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem('soc_lead_os_token', token);
  else localStorage.removeItem('soc_lead_os_token');
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    cache: 'no-store',
    credentials: 'same-origin',
    ...options,
    headers,
  });

  if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/me')) {
    setStoredToken(null);
    window.dispatchEvent(new Event('soc-auth-expired'));
  }

  const text = await res.text();
  let parsed: any = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { message: text };
  }

  if (!res.ok) {
    throw new Error(parsed.error || parsed.message || `Request failed (${res.status})`);
  }
  return parsed as T;
}

export async function downloadReportFile(reportType: string, format: 'PDF' | 'CSV'): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/client/reports/export?type=${encodeURIComponent(reportType)}&format=${format}`, {
    credentials: 'same-origin',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Report export failed');
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : `soc-report.${format.toLowerCase()}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function downloadAcademyPrepReport(): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/academy/report/pdf`, {
    credentials: 'same-origin',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Preparation report export failed');
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : 'soc-lead-prep-report.pdf';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

