import { AIMessageType, MessageTone } from '@prisma/client'

export function getPrompt(messageType: AIMessageType, tone: MessageTone, industry?: string, role?: string): string {
  const basePrompt = `You are an expert sales consultant helping to write highly personalized outreach messages. Your messages are professional, specific, and genuinely valuable to the recipient. You always personalize based on the lead's company, role, and pain points.`

  const toneGuide = getToneGuide(tone)
  const typeGuide = getTypeGuide(messageType)

  const engineering = `Prompt engineering rules:
- Industry-aware: tailor wording, examples and value to the lead's industry when known.
- Role-aware: speak to the priorities of the lead's job title / seniority.
- Context-aware: use the lead's company, recent notes and tags as specific hooks — never generic.
- Personalize the opening line to the individual; avoid template language.`

  const outputRules = `Output rules (strict):
- Return ONLY the final message text — no preamble, labels, markdown, code fences or quotes.
- Do NOT include unresolved placeholders like {{firstName}} or [Company]; write the real details.
- Keep it human, specific and free of clichés ("I hope this finds you well", "circle back").`

  const industryGuide = getIndustryGuide(industry)
  const roleGuide = getRoleGuide(role)
  return [basePrompt, engineering, industryGuide, roleGuide, toneGuide, typeGuide, outputRules].filter(Boolean).join('\n\n')
}

function getToneGuide(tone: MessageTone): string {
  switch (tone) {
    case 'PROFESSIONAL':
      return `Tone: Use formal, professional language. Focus on mutual benefit and credentials. Avoid excessive enthusiasm.`
    case 'FRIENDLY':
      return `Tone: Be warm and approachable. Use conversational language. Show genuine interest in their success.`
    case 'CONSULTATIVE':
      return `Tone: Position yourself as an advisor. Ask thoughtful questions. Focus on understanding their challenges first.`
    case 'DIRECT':
      return `Tone: Be concise and to the point. Lead with the value proposition. No fluff, all substance.`
    case 'EXECUTIVE':
      return `Tone: Assume the recipient is busy and important. Use metrics and ROI. Respect their time with brevity.`
    default:
      return `Tone: Be professional and personalized.`
  }
}

function getTypeGuide(messageType: AIMessageType): string {
  switch (messageType) {
    case 'CONNECTION_MESSAGE':
      return `Message Type: LinkedIn Connection Request Message
      - Keep it brief (2-3 sentences max)
      - Mention how you found them or mutual connections
      - Give one specific reason why connecting would be valuable
      - End with a soft call to action`

    case 'FOLLOWUP_MESSAGE':
      return `Message Type: Follow-up Message
      - Reference your previous interaction specifically
      - Add new information or perspective
      - Show you've been thinking about their needs
      - Make it easy to say yes to next steps`

    case 'SALES_PITCH':
      return `Message Type: Sales Pitch
      - Lead with the customer's problem
      - Show how your solution solves it specifically
      - Include a relevant metric or case study
      - End with a specific next step (demo, call, etc.)`

    case 'COLD_OUTREACH':
      return `Message Type: Cold Outreach Message
      - Show you've done your research on them/their company
      - Lead with a problem they likely face
      - Briefly position your solution
      - Make it extremely easy to respond (yes/no question)`

    case 'CALL_INVITATION':
      return `Message Type: Call Invitation
      - Make it about them, not you
      - Specify the time investment (15/20/30 min)
      - Give them options for timing
      - End with a specific, easy call to action`

    case 'REENGAGEMENT':
      return `Message Type: Re-engagement Message
      - Acknowledge the time gap
      - Show what's changed (new feature, new insights, etc.)
      - Reference your past interaction positively
      - Give them a specific reason to re-engage`

    default:
      return `Write a professional, personalized message.`
  }
}

export const messageTypes = [
  'CONNECTION_MESSAGE',
  'FOLLOWUP_MESSAGE',
  'SALES_PITCH',
  'COLD_OUTREACH',
  'CALL_INVITATION',
  'REENGAGEMENT',
] as const

export const tones = [
  'PROFESSIONAL',
  'FRIENDLY',
  'CONSULTATIVE',
  'DIRECT',
  'EXECUTIVE',
] as const

export const lengths = ['SHORT', 'MEDIUM', 'LONG'] as const


/** Industry-based prompt engineering: concrete framing per vertical. */
export function getIndustryGuide(industry?: string): string {
  if (!industry) return ''
  const i = industry.toLowerCase()
  const pick = (hay: string[], text: string) => hay.some((h) => i.includes(h)) ? text : ''
  const guide =
    pick(['saas', 'software', 'tech', 'developer', 'devtool'],
      'Industry framing (Software/SaaS): lead with product velocity, integration ease and measurable adoption/ROI; reference their stack or recent product moves; avoid hype.') ||
    pick(['fintech', 'finance', 'bank', 'invest', 'insur'],
      'Industry framing (Finance/Fintech): emphasize security, compliance, risk reduction and hard ROI; be precise, conservative and credible.') ||
    pick(['health', 'clinic', 'medical', 'pharma', 'care'],
      'Industry framing (Healthcare): emphasize patient outcomes, compliance (e.g. HIPAA), and staff/operational efficiency; be respectful and evidence-based.') ||
    pick(['ecommerce', 'e-commerce', 'retail', 'shop', 'commerce'],
      'Industry framing (E-commerce/Retail): emphasize conversion rate, AOV, retention and seasonal timing; use concrete commerce metrics.') ||
    pick(['agency', 'market', 'advert', 'media', 'creative'],
      'Industry framing (Marketing/Agency): emphasize campaign performance, creative scale and client results; speak their KPIs (CTR, CAC, ROAS).') ||
    pick(['recruit', 'staffing', 'hr', 'talent', 'hiring'],
      'Industry framing (Recruiting/HR): emphasize time-to-hire, candidate quality and pipeline health.') ||
    pick(['manufactur', 'industrial', 'logistics', 'supply'],
      'Industry framing (Manufacturing/Logistics): emphasize uptime, efficiency, cost-per-unit and supply-chain reliability.') ||
    pick(['real estate', 'property', 'realtor', 'broker'],
      'Industry framing (Real Estate): emphasize lead volume, response speed and close rate.') ||
    pick(['education', 'edtech', 'school', 'univers', 'learn'],
      'Industry framing (Education): emphasize engagement, learning outcomes and accessibility.') ||
    `Industry framing (${industry}): tailor examples, vocabulary and the value proposition to the norms and metrics of the ${industry} industry.`
  return guide
}

/** Role-based prompt engineering: adapt to the lead's seniority. */
export function getRoleGuide(role?: string): string {
  if (!role) return ''
  const r = role.toLowerCase()
  const has = (...k: string[]) => k.some((x) => r.includes(x))
  if (has('chief', 'ceo', 'cto', 'cfo', 'cmo', 'coo', 'founder', 'president', 'owner', 'partner', 'c-level'))
    return 'Role framing (Executive): assume a busy decision-maker. Be extremely brief, lead with the strategic outcome and ROI, drop the jargon, and make the ask trivially easy.'
  if (has('vp', 'vice president', 'head of', 'director'))
    return 'Role framing (Senior leader): focus on team-level impact, efficiency gains and measurable results they can take to their own leadership.'
  if (has('manager', 'lead', 'supervisor'))
    return 'Role framing (Manager): focus on making their team\'s day-to-day easier and on hitting their targets/quotas.'
  if (has('engineer', 'developer', 'analyst', 'specialist', 'coordinator', 'associate', 'representative', 'rep', 'designer'))
    return 'Role framing (Individual contributor): focus on practical, hands-on benefits, ease of use and time saved.'
  return `Role framing: speak directly to the day-to-day priorities of a ${role}.`
}
