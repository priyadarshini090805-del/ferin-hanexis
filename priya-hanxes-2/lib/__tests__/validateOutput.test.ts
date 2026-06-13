import { validateOutput } from '@/lib/ai/service';

describe('AI output validation (Module 3 flow step 4)', () => {
  it('strips code fences and surrounding quotes', () => {
    const r = validateOutput('```\n"Hello there"\n```', 'SHORT', { leadName: 'Jane Doe' });
    expect(r.ok).toBe(true);
    expect(r.text).not.toMatch(/```|^"/);
  });
  it('rejects model refusals', () => {
    const r = validateOutput("I'm sorry, I can't help with that.", 'SHORT', {});
    expect(r.ok).toBe(false);
  });
  it('fills leftover placeholders', () => {
    const r = validateOutput('Hi {{firstName}}, quick question.', 'SHORT', { leadName: 'Jane Doe' });
    expect(r.text).toContain('Jane');
    expect(r.text).not.toContain('{{');
  });
});
