import { describe, expect, it } from 'vitest';
import { DISABILITY_OBSERVANCES, todaysDisabilityObservances, observanceCalendarDate } from '@/lib/disability-observances';

const ids = (date: string) => todaysDisabilityObservances(new Date(date)).map(o=>o.id);
describe('disability awareness calendar',()=>{
  it('starts and ends at Türkiye midnight, regardless of visitor time zone',()=>{
    expect(ids('2027-01-03T20:59:59.999Z')).toEqual([]);
    expect(ids('2027-01-03T21:00:00.000Z')).toEqual(['braille']);
    expect(ids('2027-01-04T20:59:59.999Z')).toEqual(['braille']);
    expect(ids('2027-01-04T21:00:00.000Z')).toEqual([]);
    expect(observanceCalendarDate(new Date('2027-12-31T21:00:00Z'))).toEqual({year:2028,month:1,day:1});
  });
  it('supports floating weekday dates and leap years',()=>{
    expect(ids('2027-02-08T12:00:00Z')).toContain('epilepsy');
    expect(ids('2027-02-07T12:00:00Z')).not.toContain('epilepsy');
    expect(ids('2027-02-28T12:00:00Z')).toContain('rare');
    expect(ids('2028-02-28T12:00:00Z')).not.toContain('rare');
    expect(ids('2028-02-29T12:00:00Z')).toContain('rare');
    expect(ids('2027-10-14T12:00:00Z')).toContain('sight');
    expect(ids('2030-10-10T12:00:00Z')).toEqual(['mental-health','sight']);
  });
  it('shows each date in a week without extending it',()=>{
    for(let day=10;day<=16;day++) expect(ids('2027-05-'+day+'T12:00:00Z')).toContain('disability-week-tr');
    expect(ids('2027-05-09T12:00:00Z')).not.toContain('disability-week-tr');
    expect(ids('2027-05-17T12:00:00Z')).not.toContain('disability-week-tr');
    expect(ids('2027-05-16T12:00:00Z')).toEqual(['disability-week-tr','accessibility-tr']);
    expect(ids('2027-05-20T12:00:00Z')).toContain('gaad');
    expect(ids('2027-01-07T12:00:00Z')).toContain('white-cane-week');
    expect(ids('2027-01-14T12:00:00Z')).toContain('white-cane-week');
    expect(ids('2027-01-15T12:00:00Z')).not.toContain('white-cane-week');
  });
  it('keeps the national accessibility day decree separate from population statistics',()=>{
    const day=DISABILITY_OBSERVANCES.find(o=>o.id==='accessibility-tr');
    expect(day?.dateSource.url).toBe('https://www.resmigazete.gov.tr/eskiler/2025/05/20250516-22.htm');
    expect(day?.turkey?.source.url).toContain('cdn.tbmm.gov.tr');
  });
  it('has unique identifiers, localized messages and source metadata for every published statistic',()=>{
    expect(new Set(DISABILITY_OBSERVANCES.map(o=>o.id)).size).toBe(DISABILITY_OBSERVANCES.length);
    for(const o of DISABILITY_OBSERVANCES){
      for(const lang of ['tr','en'] as const) {
        expect(o.title[lang].length).toBeGreaterThan(5);
        expect(o.message[lang].length).toBeGreaterThan(20);
      }
      expect(o.dateSource.url).toMatch(/^https:\/\//);
      for(const s of [o.worldwide,o.turkey,o.turkeySurvey]) if(s){
        expect(s.value.tr).toBeTruthy(); expect(s.value.en).toBeTruthy();
        expect(s.scope.tr).toBeTruthy(); expect(s.scope.en).toBeTruthy();
        expect(s.year).toMatch(/^(20\d\d(?:–20\d\d)?|—)$/);
        expect(s.source.url).toMatch(/^https:\/\//);
      }
    }
  });
});
