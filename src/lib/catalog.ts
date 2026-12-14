import { knowledgeBase } from '../data/knowledgeBase.ts';
import { services } from '../data/services.ts';
import type { KnowledgeTopic, ServiceCategory } from '../types/support.ts';

const ignoredSearchTerms = new Set(['a', 'an', 'and', 'for', 'help', 'i', 'in', 'is', 'me', 'my', 'of', 'the', 'to', 'with']);

function getSearchTerms(text: string): string[] {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((term) => term.length > 1 && !ignoredSearchTerms.has(term)) ?? [];
}

export function searchServices(category: ServiceCategory, keywords: string) {
  const service = services.find((item) => item.category === category);
  if (!service) return [];

  const terms = getSearchTerms(keywords);
  const searchableText = getSearchTerms(
    `${service.title} ${service.description} ${service.keywords.join(' ')}`,
  );
  const matches = terms.length === 0 || terms.some((term) => searchableText.includes(term));

  if (!matches) return [];

  return [
    {
      category: service.category,
      name: service.title,
      description: service.description,
      matchingKeywords: service.keywords,
      locationCoverageConfigured: false,
    },
  ];
}

export function searchHelpArticles(query: string, category?: KnowledgeTopic) {
  const terms = getSearchTerms(query);

  return knowledgeBase
    .filter((entry) => category === undefined || entry.topic === category)
    .map((entry) => {
      const searchableText = getSearchTerms(
        `${entry.label} ${entry.keywords.join(' ')} ${entry.answer}`,
      );
      const matchCount = terms.filter((term) => searchableText.includes(term)).length;
      return { entry, matchCount };
    })
    .filter(({ matchCount }) => terms.length > 0 && matchCount > 0)
    .sort((left, right) => right.matchCount - left.matchCount)
    .map(({ entry }) => ({
      category: entry.topic,
      title: entry.label,
      content: entry.answer,
      offersSupportRequest: entry.offersSupportRequest ?? false,
    }));
}

const hazardousProblem =
  /\b(?:smoke|fire|sparking|sparks|exposed wire|electric shock|carbon monoxide|co alarm|co detector|flood(?:ing)?|sewage backup)\b|(?:\b(?:gas.{0,20}(?:leak|smell|odor)|(?:smell|odor)s?.{0,20}gas)\b)|(?:\b(?:burnt|burning|electrical).{0,20}(?:smell|odor)|(?:smell|odor)s?.{0,20}(?:burnt|burning|electrical)\b)|(?:\b(?:water|wet|flood(?:ing)?).{0,30}\b(?:outlet|electrical|wiring|appliance)\b|\b(?:outlet|electrical|wiring|appliance).{0,30}\b(?:water|wet|flood(?:ing)?)\b)/i;

const emergencyGuidance =
  'Move away from the affected area and do not touch equipment or attempt repairs. If there is smoke, fire, a gas smell, shock risk, or immediate danger, leave the area and contact local emergency services or the relevant utility emergency line. Otherwise, contact a qualified, licensed professional.';

export function getTroubleshootingGuide(category: ServiceCategory, problemDescription: string) {
  if (hazardousProblem.test(problemDescription)) {
    return {
      category,
      urgent: true,
      guidance: emergencyGuidance,
      professionalHelpRecommended: true,
    };
  }

  const entry = knowledgeBase.find((item) => item.topic === category);

  return {
    category,
    urgent: false,
    guidance:
      entry?.answer ??
      'Stop troubleshooting and contact a qualified, licensed professional for guidance.',
    professionalHelpRecommended: true,
  };
}
