import { describe, expect, it } from 'vitest';
import { addCustomProdromal, findHomeRecordProblem, hasHomeRecordChanges, homeFormFromRecord, toHomeRecordInput, toTryDraft } from './homeRecord';
import { applyTryDraft } from './tryDraft';
import { recordToSheetForm } from './recordForm';
import type { JournalRecord } from './types';

const record: JournalRecord = {
  id: 1, recordDate: '2026-12-20', medicationStatus: null, avgSleep: 'H6_7', stressLevel: null, hadSymptoms: true,
  prodromalSymptoms: ['다리 저림'], severity: 2, triggers: ['SEXUAL_ACTIVITY'], memo: ' 띄어쓰기까지 ', mood: 'PEACEFUL',
  sleepHours: 6.25, supplementTaken: true, exerciseDone: true, createdAt: '', updatedAt: '',
};

describe('home record card', () => {
  it('changes only what the member touched', () => {
    const input = toHomeRecordInput('2026-12-20', { ...homeFormFromRecord(record), stressLevel: 'LOW' }, record);
    expect(input).toEqual({
      recordDate: '2026-12-20', medicationStatus: null, avgSleep: 'H6_7', stressLevel: 'LOW', hadSymptoms: true,
      prodromalSymptoms: ['다리 저림'], severity: 2, triggers: ['SEXUAL_ACTIVITY'], memo: ' 띄어쓰기까지 ', mood: 'PEACEFUL',
      sleepHours: 6.25, supplementTaken: true, exerciseDone: true,
    });
  });
  it('leaves stress empty instead of guessing', () => {
    const input = toHomeRecordInput('2026-12-21', { ...homeFormFromRecord(null), supplementTaken: true }, null);
    expect(input).toMatchObject({ stressLevel: null, sleepHours: 7, avgSleep: 'H7_PLUS', hadSymptoms: false, memo: null });
  });
  it('keeps stress empty when a saved record is opened again', () => {
    expect(recordToSheetForm(record, '2026-12-20', 'edit').stressLevel).toBeNull();
  });
  it('asks before saving an answer the server cannot leave empty', () => {
    const empty = homeFormFromRecord(null);
    expect(findHomeRecordProblem(empty)).toBe('supplement');
    expect(findHomeRecordProblem({ ...empty, supplementTaken: false, hadSymptoms: true })).toBe('severity');
    expect(findHomeRecordProblem({ ...empty, supplementTaken: false })).toBeNull();
  });
  it('drops symptom details when the switch is off', () => {
    const input = toHomeRecordInput('2026-12-20', { ...homeFormFromRecord(record), hadSymptoms: false, hasProdromal: false }, record);
    expect(input).toMatchObject({ hadSymptoms: false, severity: null, triggers: [], prodromalSymptoms: [] });
  });
  it('carries the symptom switch through login', () => {
    const draft = toTryDraft('2026-12-21', { ...homeFormFromRecord(null), hadSymptoms: true });
    expect(applyTryDraft(recordToSheetForm(null, '2026-12-21', 'daily'), draft).hadSymptoms).toBe(true);
  });
  it('asks which feeling when the early sign switch is on but empty', () => {
    const on = { ...homeFormFromRecord(null), supplementTaken: true, hasProdromal: true };
    expect(findHomeRecordProblem(on)).toBe('prodromal');
    expect(findHomeRecordProblem(addCustomProdromal(on, '   '))).toBe('prodromal');
    expect(findHomeRecordProblem(addCustomProdromal(on, ' 다리 저림 '))).toBeNull();
  });
  it('adds typed text once, and only while the switch is on', () => {
    const on = { ...homeFormFromRecord(null), hasProdromal: true };
    const added = addCustomProdromal(on, ' 다리 저림 ');
    expect(added.prodromalSymptoms).toEqual(['다리 저림']);
    expect(addCustomProdromal(added, '다리 저림').prodromalSymptoms).toEqual(['다리 저림']);
    expect(addCustomProdromal({ ...on, hasProdromal: false }, '다리 저림').prodromalSymptoms).toEqual([]);
  });
  it('hands typed text over to the record page through login', () => {
    const draft = toTryDraft('2026-12-21', addCustomProdromal({ ...homeFormFromRecord(null), hasProdromal: true }, '다리 저림'));
    expect(applyTryDraft(recordToSheetForm(null, '2026-12-21', 'daily'), draft).prodromalSymptoms).toEqual(['다리 저림']);
  });
  it('knows whether anything was changed since the record was opened', () => {
    expect(hasHomeRecordChanges(homeFormFromRecord(null), null)).toBe(false);
    expect(hasHomeRecordChanges(homeFormFromRecord(record), record)).toBe(false);
    expect(hasHomeRecordChanges({ ...homeFormFromRecord(record), memo: '고침' }, record)).toBe(true);
  });
});
