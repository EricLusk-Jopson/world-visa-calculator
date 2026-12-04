import { describe, it, expect } from 'vitest';
import { getBelarusRule, BELARUS } from './belarus';
import { BelarusSources } from '@/data/sources';
import { selectEntitlement, assessStay } from '@/features/calculator/utils/stayCalculator';
import { isEntitled, type PerVisitLimit, type CalendarPeriodLimit } from '@/types';

describe('getBelarusRule', () => {
  it('falls back to defaultRule (visa_required) for an unknown code', () => {
    const rule = getBelarusRule('XX');
    expect(rule.access).toBe('visa_required');
    expect(rule).toEqual(BELARUS.defaultRule);
  });

  it('falls back to defaultRule (visa_required) for null input', () => {
    const rule = getBelarusRule(null);
    expect(rule.access).toBe('visa_required');
    expect(rule).toEqual(BELARUS.defaultRule);
  });

  it('cites the general visa-required page as the default rule\'s source', () => {
    expect(BELARUS.defaultRule.access).toBe('visa_required');
    if (BELARUS.defaultRule.access !== 'visa_required') return;
    expect(BELARUS.defaultRule.source).toEqual(BelarusSources.general);
  });
});

describe('Belarus — member state completeness', () => {
  it('encodes Belarus (BY) itself as free_movement, not visa_required', () => {
    expect(BELARUS.passportRules['BY']).toEqual({ access: 'free_movement' });
  });
});

describe('Belarus — European any-border override (temporal windows through 2027-12-31)', () => {
  it('France (FR) gets the any-border override for a trip before the window closes', () => {
    const rule = getBelarusRule('FR');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const selection = selectEntitlement(rule, '2026-10-01');
    expect(selection).not.toBeNull();
    expect(selection!.isOverride).toBe(true);
    const limit = selection!.selected.limits[0] as PerVisitLimit;
    expect(limit.type).toBe('per_visit');
    expect(limit.value).toBe(30);
  });

  it('France (FR) falls back to the airport-only rule for a trip after the window closes', () => {
    const rule = getBelarusRule('FR');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const selection = selectEntitlement(rule, '2028-03-01');
    expect(selection).not.toBeNull();
    expect(selection!.isOverride).toBe(false);
    const limits = selection!.selected.limits;
    expect(limits.some((l) => l.type === 'per_visit' && l.value === 30)).toBe(true);
    expect(limits.some((l) => l.type === 'calendar_period')).toBe(false);
  });

  it('France (FR) keeps the any-border override through the 2027 extension (rule change 20)', () => {
    const rule = getBelarusRule('FR');
    if (!isEntitled(rule)) throw new Error('expected entitled');
    const during2027 = selectEntitlement(rule, '2027-03-01');
    expect(during2027!.isOverride).toBe(true);
    expect(during2027!.activeWindow?.validUntil).toBe('2027-12-31');
    expect(selectEntitlement(rule, '2026-06-01')!.activeWindow?.validUntil).toBe('2026-12-31');
  });

  it.each(['PL', 'LV', 'LT'])('%s gets a 90-day (not 30-day) any-border override', (code) => {
    const rule = getBelarusRule(code);
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const selection = selectEntitlement(rule, '2026-10-01');
    const limit = selection!.selected.limits[0] as PerVisitLimit;
    expect(limit.value).toBe(90);
  });

  it('the active override still stacks the 90-day-per-calendar-year cap (does not lift it)', () => {
    const rule = getBelarusRule('DE');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const selection = selectEntitlement(rule, '2026-10-01');
    expect(selection!.isOverride).toBe(true);
    const limits = selection!.selected.limits;
    expect(limits.some((l) => l.type === 'per_visit' && l.value === 30)).toBe(true);
    const calendarLimit = limits.find((l): l is CalendarPeriodLimit => l.type === 'calendar_period');
    expect(calendarLimit).toBeDefined();
    expect(calendarLimit!.days).toBe(90);
    expect(calendarLimit!.periodDays).toBe(365);
  });

  it('Poland (90-day override) also stacks the same 90-day-per-calendar-year cap', () => {
    const rule = getBelarusRule('PL');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const selection = selectEntitlement(rule, '2026-10-01');
    const limits = selection!.selected.limits;
    expect(limits.some((l) => l.type === 'calendar_period')).toBe(true);
  });
});

describe('Belarus — airport-only fallback (30 days per visit, no yearly cap)', () => {
  it.each(['CA', 'JP', 'AU'])('%s has no European override — plain airport-only entitlement', (code) => {
    const rule = getBelarusRule(code);
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    expect(rule.entitlements).toHaveLength(1);
    expect(rule.entitlements[0].temporalWindows).toBeUndefined();
    const limits = rule.entitlements[0].limits;
    expect(limits).toEqual([{ type: 'per_visit', value: 30, unit: 'days' }]);
  });

  it('carries the airport-list note and the Russia-arrival restriction note', () => {
    const rule = getBelarusRule('CA');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const notes = rule.entitlements[0].notes ?? [];
    expect(notes.some((n) => n.text.toLowerCase().includes('minsk national airport'))).toBe(true);
    expect(notes.some((n) => n.text.toLowerCase().includes('russia'))).toBe(true);
  });

});

// The European override (any border, until 31 December 2026) stacks a
// 90-day-per-calendar-year cap on its per-visit limit; these exercise that
// stacked shape through France's override entitlement.
describe('Belarus — European override: 90 days per calendar year stacked on 30 per visit', () => {
  it('unlimited 30-day visits but capped at 90 total days within a calendar year (stacked-limit regression)', () => {
    const rule = getBelarusRule('FR');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const limits = rule.entitlements[0].limits;

    // Two prior 35-day trips this calendar year (70 days used, well under
    // any single visit's 30-day cap individually) leave only a 20-day
    // calendar-year budget — tighter than a fresh 30-day per-visit
    // allowance, so calendar_period must be the binding constraint here.
    const priorTrips = [
      { id: 'a', region: 0, entryDate: '2026-01-01', exitDate: '2026-02-04' }, // 35 days
      { id: 'b', region: 0, entryDate: '2026-02-20', exitDate: '2026-03-26' }, // 35 days
    ];
    const result = assessStay(limits, priorTrips as never, '2026-04-01', '2026-04-05');
    expect(result).not.toBeNull();
    // 90 - 70 = 20 days of calendar-year budget remain vs. per_visit's
    // fresh 30-day allowance — calendar_period is the worse constraint.
    expect(result!.limitType).toBe('calendar_period');
    expect(result!.daysRemaining).toBe(15);
  });

  it('reports cumulative days used across the whole calendar year, not just this trip', () => {
    const rule = getBelarusRule('FR');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const limits = rule.entitlements[0].limits;

    // Three prior trips totaling 90 days already used in 2026; a 4th,
    // 5-day trip should report 95 of 90 used (not 5 of 90) and carry a
    // breakdown of every contributing trip.
    const priorTrips = [
      { id: 'a', region: 0, entryDate: '2026-01-01', exitDate: '2026-01-30' }, // 30 days
      { id: 'b', region: 0, entryDate: '2026-03-01', exitDate: '2026-03-30' }, // 30 days
      { id: 'c', region: 0, entryDate: '2026-05-01', exitDate: '2026-05-30' }, // 30 days
    ];
    const result = assessStay(limits, priorTrips as never, '2026-07-01', '2026-07-05');
    expect(result).not.toBeNull();
    expect(result!.limitType).toBe('calendar_period');
    expect(result!.tripDays).toBe(5);
    expect(result!.daysUsed).toBe(95);
    expect(result!.daysAllowed).toBe(90);
    expect(result!.variant).toBe('danger');
    expect(result!.daysRemaining).toBeLessThan(0);
    expect(result!.contributions).toHaveLength(4);
    expect(result!.contributions!.filter((c) => c.isCurrentTrip)).toHaveLength(1);
    expect(result!.contributions!.reduce((sum, c) => sum + c.days, 0)).toBe(95);
    // The 90-day budget was already exhausted by the three prior trips
    // before this 4th trip's entry date — it cannot be started at all, so
    // there is no valid "latest exit" date (see canEnter: false below).
    expect(result!.canEnter).toBe(false);
  });

  it('canEnter is false when the budget is already exhausted before entry — no valid exit date exists', () => {
    const rule = getBelarusRule('FR');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    const limits = rule.entitlements[0].limits;

    // Exactly 90 days already used (three 30-day trips) before this 4th
    // trip even begins — the trip cannot be started under any circumstance.
    const priorTrips = [
      { id: 'a', region: 0, entryDate: '2026-01-01', exitDate: '2026-01-30' },
      { id: 'b', region: 0, entryDate: '2026-03-01', exitDate: '2026-03-30' },
      { id: 'c', region: 0, entryDate: '2026-05-01', exitDate: '2026-05-30' },
    ];
    const result = assessStay(limits, priorTrips as never, '2026-07-01', '2026-07-01');
    expect(result).not.toBeNull();
    expect(result!.canEnter).toBe(false);
  });

  it('canEnter is true when the budget still has room at entry, even if this trip alone would exceed it', () => {
    const rule = getBelarusRule('FR');
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    // Isolate the calendar_period limit alone — Belarus also stacks a
    // 30-day per_visit cap that would otherwise dominate a 95-day trip and
    // mask what calendar_period's own canEnter/maxExitDate resolve to.
    const calendarLimit = rule.entitlements[0].limits.find(
      (l): l is CalendarPeriodLimit => l.type === 'calendar_period',
    )!;

    // No prior trips this year — the traveler can legitimately start a trip
    // on 1 Jan, even though a 95-day stay would exceed the 90-day budget
    // partway through. The limit is hit DURING this trip, not before it, so
    // a real "latest exit" date exists and canEnter must be true.
    const result = assessStay([calendarLimit], [] as never, '2026-01-01', '2026-04-05');
    expect(result).not.toBeNull();
    expect(result!.canEnter).toBe(true);
    expect(result!.maxExitDate).toBe('2026-03-31');
  });
});

describe('Belarus — reclassified visa_required (source lists as visa-free, but requires another visa)', () => {
  it.each(['HT', 'GM', 'EG', 'IN', 'JO', 'IR', 'LB', 'NA', 'PK', 'WS', 'ZA'])(
    '%s is visa_required, not entitled',
    (code) => {
      const rule = getBelarusRule(code);
      expect(rule.access).toBe('visa_required');
      if (rule.access !== 'visa_required') return;
      expect(rule.source).toEqual(BelarusSources.airport);
      expect(rule.notes?.[0]?.text.toLowerCase()).toContain('another jurisdiction');
    },
  );
});

describe('Belarus — note wording never restates the source citation', () => {
  it('no note text starts with "Source"', () => {
    for (const rule of Object.values(BELARUS.passportRules)) {
      const notes =
        rule.access === 'entitled'
          ? rule.entitlements.flatMap((e) => e.notes ?? [])
          : rule.access === 'visa_required'
            ? (rule.notes ?? [])
            : [];
      for (const note of notes) {
        expect(note.text.toLowerCase().startsWith('source')).toBe(false);
      }
    }
  });
});

describe('Belarus — bilateral visa-free, no stated stay (90/180 assumed)', () => {
  const codes = ['AM', 'AZ', 'EC', 'GE', 'KG', 'KZ', 'MD', 'RU', 'TJ', 'UA', 'UZ'];

  it.each(codes)('%s is visa-free with a 90/180 rolling window, cited to the general visa-free page', (code) => {
    const rule = getBelarusRule(code);
    expect(isEntitled(rule)).toBe(true);
    if (!isEntitled(rule)) return;
    expect(rule.entitlements).toHaveLength(1);
    const [entitlement] = rule.entitlements;
    expect(entitlement.limits).toEqual([{ type: 'rolling_window', days: 90, windowDays: 180 }]);
    expect(entitlement.source).toEqual(BelarusSources.bilateral);
  });

  it.each(codes)('%s says the MFA states no maximum stay', (code) => {
    const rule = getBelarusRule(code);
    if (!isEntitled(rule)) throw new Error('expected entitled');
    expect(rule.entitlements[0].notes?.some((n) => n.text.includes('states no maximum stay'))).toBe(true);
  });
});

describe('Belarus — bilateral visa-free, stated stay', () => {
  const limitsOf = (code: string) => {
    const rule = getBelarusRule(code);
    if (!isEntitled(rule)) throw new Error(`${code}: expected entitled`);
    expect(rule.entitlements).toHaveLength(1);
    expect(rule.entitlements[0].source).toEqual(BelarusSources.bilateral);
    return rule.entitlements[0].limits;
  };
  const perVisit = (value: number) => ({ type: 'per_visit', value, unit: 'days' });
  const calendar90 = { type: 'calendar_period', days: 90, periodDays: 365 };

  it.each(['BR', 'CO', 'MN', 'NI', 'VE', 'AE'])('%s: 90 days per visit', (code) => {
    expect(limitsOf(code)).toEqual([perVisit(90)]);
  });

  it.each(['CU', 'LA', 'ME', 'MM', 'OM', 'QA', 'KN', 'RS', 'TR', 'VN', 'HK'])('%s: 30 days per visit', (code) => {
    expect(limitsOf(code)).toEqual([perVisit(30)]);
  });

  it.each(['AL', 'CN', 'MO'])('%s: 30 days per visit, at most 90 per calendar year', (code) => {
    expect(limitsOf(code)).toEqual([perVisit(30), calendar90]);
  });

  it('Argentina: 90 days within the calendar year', () => {
    expect(limitsOf('AR')).toEqual([calendar90]);
  });

  it('Israel: 90 days in any 180', () => {
    expect(limitsOf('IL')).toEqual([{ type: 'rolling_window', days: 90, windowDays: 180 }]);
  });

  it('Nicaragua and Oman are no longer limited to the six airports', () => {
    for (const code of ['NI', 'OM']) {
      const rule = getBelarusRule(code);
      if (!isEntitled(rule)) throw new Error('expected entitled');
      expect(rule.entitlements[0].notes?.some((n) => n.text.toLowerCase().includes('minsk national airport'))).toBe(false);
    }
  });
});
