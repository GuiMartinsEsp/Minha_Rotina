export const DURATION_PRESETS = [15, 30, 45, 60, 90, 120, 180, 240, 300];
export const MIN_DURATION = 5;
export const MAX_DURATION = 1440;

/** 285 → "4h45", 45 → "45 min" */
export const formatDuration = m => {
  if (m < 60) return `${m} min`;
  const rest = m % 60;
  return `${Math.floor(m / 60)}h${rest ? String(rest).padStart(2, '0') : ''}`;
};

/** Aceita "4h30", "1:15", "1,5h", "90" e "90 min". Devolve minutos ou null. */
export const parseDuration = text => {
  const v = String(text || '').toLowerCase().replace(/\s|min|utos?/g, '').replace(',', '.');
  const clock = /^(\d+):(\d{1,2})$/.exec(v);
  if (clock) return +clock[1] * 60 + +clock[2];
  const hours = /^(\d+(?:\.\d+)?)h(\d{1,2})?$/.exec(v);
  if (hours) return Math.round(+hours[1] * 60) + (+hours[2] || 0);
  return /^\d+$/.test(v) ? +v : null;
};

export const clampDuration = m => Math.max(MIN_DURATION, Math.min(MAX_DURATION, m));
export const isValidDuration = m => m != null && m >= MIN_DURATION && m <= MAX_DURATION;
