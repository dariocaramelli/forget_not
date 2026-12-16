import type { Answer, Answers, Condition, Id, Question, Rule } from './types';

export function isEmptyCondition(c: Condition): boolean {
  return c.type === 'options' ? c.optionIds.length === 0 : c.min == null && c.max == null;
}

export function conditionMatches(c: Condition, answers: Answers): boolean {
  if (isEmptyCondition(c)) return true;
  const answer: Answer | undefined = answers[c.questionId];
  if (answer == null) return false;
  if (c.type === 'options') {
    return Array.isArray(answer) && answer.some((id) => c.optionIds.includes(id));
  }
  if (typeof answer !== 'number') return false;
  return (c.min == null || answer >= c.min) && (c.max == null || answer <= c.max);
}

export function ruleMatches(rule: Rule, answers: Answers): boolean {
  return rule.every((c) => conditionMatches(c, answers));
}

export function sortedQuestions(questions: Record<Id, Question>): Question[] {
  return Object.values(questions).sort((a, b) => a.order - b.order);
}

export function describeCondition(c: Condition, questions: Record<Id, Question>): string | null {
  const q = questions[c.questionId];
  if (!q || isEmptyCondition(c)) return null;
  if (c.type === 'options') {
    const labels = q.options.filter((o) => c.optionIds.includes(o.id)).map((o) => o.label);
    return `${q.label}: ${labels.join(' or ')}`;
  }
  if (c.min != null && c.max != null) {
    return c.min === c.max ? `${q.label} = ${c.min}` : `${q.label} ${c.min}–${c.max}`;
  }
  return c.min != null ? `${q.label} ≥ ${c.min}` : `${q.label} ≤ ${c.max}`;
}

export function describeRule(rule: Rule, questions: Record<Id, Question>): string {
  const parts = rule.map((c) => describeCondition(c, questions)).filter((p): p is string => !!p);
  return parts.length ? parts.join(' · ') : 'Always';
}

export function describeAnswers(answers: Answers, questions: Record<Id, Question>): string {
  const parts: string[] = [];
  for (const q of sortedQuestions(questions)) {
    const a = answers[q.id];
    if (a == null) continue;
    if (typeof a === 'number') {
      parts.push(`${q.label}: ${a}`);
    } else {
      parts.push(...q.options.filter((o) => a.includes(o.id)).map((o) => o.label));
    }
  }
  return parts.join(' · ');
}
