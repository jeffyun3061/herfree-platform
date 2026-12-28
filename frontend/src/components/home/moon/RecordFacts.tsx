import { recordSleepHours } from '@/domain/journal/homeRecord';
import { JOURNAL_DETAIL_PRODROMAL_OPTIONS } from '@/domain/journal/options';
import { getTriggerLabel, type JournalRecord } from '@/domain/journal/types';
import styles from './moon.module.css';

const STRESS_TEXT = { LOW: '낮아요', MEDIUM: '보통', HIGH: '높아요' } as const;

export type RecordFactsSource = Pick<
  JournalRecord,
  'sleepHours' | 'avgSleep' | 'supplementTaken' | 'stressLevel' | 'prodromalSymptoms' | 'hadSymptoms' | 'severity' | 'triggers'
>;

function prodromalLabel(value: string): string {
  return JOURNAL_DETAIL_PRODROMAL_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

/** 하루 기록 요약. 저장한 뒤 카드와 달력 아래 카드가 같이 쓴다. */
export function RecordFacts({ record }: { record: RecordFactsSource }) {
  const sleep = recordSleepHours(record);
  const prodromal = record.prodromalSymptoms.filter((value) => value !== 'NONE').map(prodromalLabel);
  const symptoms = [record.severity ? `5 중 ${record.severity}` : '있었어요', ...record.triggers.map(getTriggerLabel)];
  const facts: Array<[string, string]> = [
    ['잠', sleep == null ? '안 적었어요' : `${sleep}시간`],
    ['영양제', record.supplementTaken ? '먹었어요' : '안 먹었어요'],
    ['스트레스', record.stressLevel ? STRESS_TEXT[record.stressLevel] : '안 골랐어요'],
  ];
  if (prodromal.length > 0) facts.push(['전조증상', prodromal.join(', ')]);
  if (record.hadSymptoms) facts.push(['증상', symptoms.join(', ')]);
  return (
    <dl className={styles.facts}>
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
